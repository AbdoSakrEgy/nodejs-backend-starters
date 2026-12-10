import { CanActivate, ExecutionContext, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { decodeToken } from '../utils/decode.token';
import { UserRepository, type PublicUser, type Role } from '../../modules/user/user.repository';
import { ForbiddenError, NotFoundError } from '../utils/error/app.error';

export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export type AuthRequest = Request & { user: PublicUser };

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly users: UserRepository) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    const payload = decodeToken({ authorization: req.headers.authorization ?? '' });
    try { req.user = await this.users.get(payload.userId); }
    catch (error) {
      if (error instanceof NotFoundError) throw new UnauthorizedException('Account is inactive');
      throw error;
    }
    const roles = this.reflector.get<Role[]>('roles', context.getHandler());
    if (roles && !roles.includes(req.user.role)) throw new ForbiddenError();
    return true;
  }
}
