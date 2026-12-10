import { Injectable } from '@nestjs/common';
import { hashData } from '../../shared/utils/bcrypt';
import { UserRepository } from './user.repository';
import type { CreateUserDTO, UpdateUserDTO } from './user.validators';

@Injectable()
export class UserService {
  constructor(private readonly users: UserRepository) {}
  list() { return this.users.list(); }
  get(id: string) { return this.users.get(id); }
  async create(data: CreateUserDTO) {
    const hash = await hashData(data.password);
    return this.users.create(data.name, data.email, hash, data.role);
  }
  update(id: string, data: UpdateUserDTO) { return this.users.update(id, data); }
  remove(id: string) { return this.users.remove(id); }
}
