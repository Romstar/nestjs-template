import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../../common/decorators/public.decorator';
import { GracefulShutdownService } from '../../common/shutdown/graceful-shutdown.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly gracefulShutdown: GracefulShutdownService,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  check() {
    this.assertReady();
    return this.health.check([() => this.db.pingCheck('database')]);
  }

  @Public()
  @Get('live')
  live() {
    // Liveness stays up during drain so the process is not restarted mid-shutdown.
    return { status: 'ok' };
  }

  @Public()
  @Get('ready')
  @HealthCheck()
  ready() {
    this.assertReady();
    return this.health.check([() => this.db.pingCheck('database')]);
  }

  private assertReady(): void {
    if (this.gracefulShutdown.isShuttingDown()) {
      throw new ServiceUnavailableException('Application is shutting down');
    }
  }
}
