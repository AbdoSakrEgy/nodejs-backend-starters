import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { randomUUID } from 'node:crypto';

export type Role = 'user' | 'admin' | 'superadmin';

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop({ type: String, default: randomUUID })
  _id!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true, unique: true, lowercase: true })
  email!: string;

  @Prop({ required: true, select: false })
  passwordHash!: string;

  @Prop({ type: String, enum: ['user', 'admin', 'superadmin'], default: 'user', required: true })
  role!: Role;

  @Prop({ default: true })
  active!: boolean;
}

export const userSchema = SchemaFactory.createForClass(User);
