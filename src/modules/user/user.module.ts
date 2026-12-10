import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, userSchema } from '../../DB/models/user.model';
import { AccessGuard } from '../../shared/guards/access.guard';
import { UserController } from './user.controller';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: User.name, schema: userSchema }])],
  controllers: [UserController],
  providers: [UserRepository, UserService, AccessGuard],
  exports: [UserRepository],
})
export class UserModule {}
