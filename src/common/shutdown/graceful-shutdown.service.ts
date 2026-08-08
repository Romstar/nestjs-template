import {
  BeforeApplicationShutdown,
  Inject,
  Injectable,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

@Injectable()
export class GracefulShutdownService
  implements BeforeApplicationShutdown, OnApplicationShutdown
{
  private shuttingDown = false;

  constructor(
    private readonly configService: ConfigService,
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
  ) {}

  isShuttingDown(): boolean {
    return this.shuttingDown;
  }

  async beforeApplicationShutdown(signal?: string): Promise<void> {
    this.shuttingDown = true;

    this.logger.info('Shutdown signal received', {
      context: 'GracefulShutdown',
      signal: signal ?? 'unknown',
    });

    const drainMs = this.configService.get<number>('shutdown.drainMs', 0);

    if (drainMs > 0) {
      this.logger.info('Draining in-flight traffic before exit', {
        context: 'GracefulShutdown',
        drainMs,
      });
      await new Promise((resolve) => setTimeout(resolve, drainMs));
    }
  }

  onApplicationShutdown(signal?: string): void {
    this.logger.info('Application shutdown complete', {
      context: 'GracefulShutdown',
      signal: signal ?? 'unknown',
    });
  }
}
