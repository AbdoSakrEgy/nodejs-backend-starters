import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  getHealth() {
    return {
      success: true,
      message: 'Server is healthy',
      data: this.health.getStatus(),
    };
  }
}
