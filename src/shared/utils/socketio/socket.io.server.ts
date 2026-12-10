import { BeforeApplicationShutdown, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Server, type Socket } from 'socket.io';
import { UserRepository } from '../../../modules/user/user.repository';
import { env } from '../../../config/env';
import { decodeToken } from '../decode.token';
import { sendMessage } from './listeners/chat.listener';

@Injectable()
export class RealtimeService implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private io!: Server;
  constructor(private readonly adapter: HttpAdapterHost, private readonly users: UserRepository) {}

  onApplicationBootstrap() {
    this.io = new Server(this.adapter.httpAdapter.getHttpServer(), { cors: { origin: env.CORS_ORIGIN } });
    this.io.use(async (socket, next) => {
      try {
        const payload = decodeToken({ authorization: socket.handshake.auth.accessToken });
        socket.data.userId = (await this.users.get(payload.userId)).id;
        next();
      } catch { next(new Error('Unauthorized')); }
    });
    this.io.on('connection', socket => this.connect(socket));
  }

  private connect(socket: Socket) {
    const userId: string = socket.data.userId;
    const room = 'user:' + userId;
    const first = !this.userOnlineStatus(userId);
    socket.join(room);
    if (first) socket.broadcast.emit('user:online', { userId });
    socket.on('chat:sendMessage', sendMessage);
    socket.on('disconnecting', () => {
      if (this.userConnectionsCount(userId) === 1) socket.broadcast.emit('user:offline', { userId });
    });
  }

  getIOServer() { return this.io; }
  onlineSockets() { return this.io.sockets.sockets; }
  onlineUsers() {
    return Array.from(this.io.sockets.adapter.rooms.keys()).filter(room => room.startsWith('user:')).map(room => room.slice(5));
  }
  userConnectionsCount(id: string | number) { return this.io.sockets.adapter.rooms.get('user:' + id)?.size ?? 0; }
  userOnlineStatus(id: string | number) { return this.userConnectionsCount(id) > 0; }
  emitToUser(id: string | number, event: string, data: unknown) { this.io.to('user:' + id).emit(event, data); }
  async beforeApplicationShutdown() { await this.io?.close(); }
}
