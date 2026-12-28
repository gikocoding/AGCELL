import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Application liveness check' })
  liveness() {
    return this.healthService.getLiveness();
  }

  @Get('db')
  @ApiOperation({ summary: 'Database connectivity check' })
  database() {
    return this.healthService.getDatabaseHealth();
  }
}
