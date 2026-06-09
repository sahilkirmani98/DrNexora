import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Public } from './guards/jwt-auth.guard';
import { SkipSubscriptionCheck } from '../subscription/decorators/skip-subscription-check.decorator';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @SkipSubscriptionCheck()
  @Get()
  async check() {
    const dbOk = await this.prisma.healthCheck();
    return {
      status: dbOk ? 'ok' : 'degraded',
      db: dbOk ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    };
  }
}
