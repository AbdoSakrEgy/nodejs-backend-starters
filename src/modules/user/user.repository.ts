import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { User, type Role } from '../../DB/models/user.model';
import { ConflictError, NotFoundError } from '../../shared/utils/error/app.error';
import type { UpdateUserDTO } from './user.validators';

export type { Role } from '../../DB/models/user.model';
export interface PublicUser { id: string; name: string; email: string; role: Role }

function publicUser({ _id, name, email, role }: User): PublicUser {
  return { id: _id, name, email, role };
}

function rethrowWriteError(error: unknown): never {
  if (error instanceof Error && 'code' in error && error.code === 11000) {
    throw new ConflictError('Email already registered');
  }
  throw error;
}

@Injectable()
export class UserRepository implements OnModuleInit {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  async onModuleInit(): Promise<void> {
    await this.users.init();
  }

  async list() {
    const users = await this.users.find({ active: true }).sort({ createdAt: 1, _id: 1 }).lean().exec();
    return users.map(publicUser);
  }

  async get(id: string) {
    const user = await this.users.findOne({ _id: id, active: true }).lean().exec();
    if (!user) throw new NotFoundError('User');
    return publicUser(user);
  }

  async credentials(email: string) {
    const user = await this.users.findOne({ email, active: true }).select('+passwordHash').lean().exec();
    if (!user) return undefined;
    return { ...publicUser(user), passwordHash: user.passwordHash };
  }

  async create(name: string, email: string, passwordHash: string, role: Role) {
    try {
      return publicUser(await this.users.create({ name, email, passwordHash, role }));
    } catch (error) {
      rethrowWriteError(error);
    }
  }

  async update(id: string, data: UpdateUserDTO) {
    try {
      const user = await this.users.findOneAndUpdate(
        { _id: id, active: true },
        { $set: data },
        { new: true, runValidators: true },
      ).lean().exec();
      if (!user) throw new NotFoundError('User');
      return publicUser(user);
    } catch (error) {
      rethrowWriteError(error);
    }
  }

  async remove(id: string) {
    const result = await this.users.updateOne({ _id: id, active: true }, { $set: { active: false } });
    if (!result.matchedCount) throw new NotFoundError('User');
  }
}
