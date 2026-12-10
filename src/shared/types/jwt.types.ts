import type { Role } from '../../modules/user/user.repository';
export interface AuthPayload { userId: string; role: Role }
export interface MyJwtPayload extends AuthPayload { iat: number; exp: number; jti: string }
