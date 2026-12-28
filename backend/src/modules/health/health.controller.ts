import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { HealthService } from './health.service';

@Public()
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
