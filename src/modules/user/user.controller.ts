import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { AccessGuard, Roles, type AuthRequest } from '../../shared/guards/access.guard';
import { SchemaPipe } from '../../shared/pipes/schema.pipe';
import { UserService } from './user.service';
import { createUserSchema, updateUserSchema, type CreateUserDTO, type UpdateUserDTO } from './user.validators';

@Controller('users')
@UseGuards(AccessGuard)
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get()
  async list() { return { success: true, message: 'Users retrieved successfully', data: await this.users.list() }; }

  @Get(':id')
  async get(@Param('id') id: string) {
    return { success: true, message: 'User retrieved successfully', data: await this.users.get(id) };
  }

  @Post()
  @Roles('admin', 'superadmin')
  async create(@Body(new SchemaPipe(createUserSchema)) data: CreateUserDTO) {
    return { success: true, message: 'User created successfully', data: await this.users.create(data) };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Req() req: AuthRequest, @Body(new SchemaPipe(updateUserSchema)) data: UpdateUserDTO) {
    if (req.user.role === 'user' && req.user.id !== id) throw new ForbiddenException();
    return { success: true, message: 'User updated successfully', data: await this.users.update(id, data) };
  }

  @Delete(':id')
  @Roles('admin', 'superadmin')
  async remove(@Param('id') id: string) {
    await this.users.remove(id);
    return { success: true, message: 'User deleted successfully' };
  }
}
