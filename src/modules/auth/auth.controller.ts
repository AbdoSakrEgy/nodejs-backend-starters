import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { SchemaPipe } from '../../shared/pipes/schema.pipe';
import { AuthService } from './auth.service';
import { loginSchema, refreshTokenSchema, registerSchema, type LoginDTO, type RefreshTokenDTO, type RegisterDTO } from './auth.validators';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  async register(@Body(new SchemaPipe(registerSchema)) input: RegisterDTO) {
    return { success: true, message: 'Registration successful', data: await this.auth.register(input) };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body(new SchemaPipe(loginSchema)) input: LoginDTO) {
    return { success: true, message: 'Login successful', data: await this.auth.login(input) };
  }

  @Post('refresh-token')
  @HttpCode(200)
  async refresh(@Body(new SchemaPipe(refreshTokenSchema)) input: RefreshTokenDTO) {
    return { success: true, message: 'Token refreshed successfully', data: await this.auth.refresh(input.refreshToken) };
  }
}
