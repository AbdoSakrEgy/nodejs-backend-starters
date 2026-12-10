import { Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../shared/utils/error/app.error';
import { compareData, hashData } from '../../shared/utils/bcrypt';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../shared/utils/jwt';
import { UserRepository, type PublicUser } from '../user/user.repository';
import type { RegisterDTO, LoginDTO } from './auth.validators';

@Injectable()
export class AuthService {
  constructor(private readonly users: UserRepository) {}

  private tokens(user: PublicUser) {
    const claims = { userId: user.id, role: user.role };
    return { accessToken: generateAccessToken(claims), refreshToken: generateRefreshToken(claims) };
  }

  async register(data: RegisterDTO) {
    const hash = await hashData(data.password);
    const user = await this.users.create(data.name, data.email, hash, 'user');
    return { user, ...this.tokens(user) };
  }

  async login(data: LoginDTO) {
    const account = await this.users.credentials(data.email);
    if (!account || !(await compareData(data.password, account.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    const { passwordHash, ...user } = account;
    return { user, ...this.tokens(user) };
  }

  async refresh(token: string) {
    const payload = verifyRefreshToken(token);
    try { return this.tokens(await this.users.get(payload.userId)); }
    catch (error) {
      if (error instanceof NotFoundError) throw new UnauthorizedError('Account is inactive');
      throw error;
    }
  }
}
