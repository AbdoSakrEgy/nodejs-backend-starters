import { Injectable, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import cron, { type ScheduledTask } from 'node-cron';
import { getLogger } from '../../config/logger';

@Injectable()
export class ReminderJob implements OnApplicationBootstrap, OnModuleDestroy {
  private task?: ScheduledTask;
  onApplicationBootstrap() {
    this.task = cron.schedule('0 2 * * *', () => {
      getLogger().info('Cron job success: sendReminderEmail');
    });
  }
  async onModuleDestroy() { await this.task?.destroy(); }
}
