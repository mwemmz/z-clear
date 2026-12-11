import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { sql } from 'kysely';
import { DatabaseService } from '../database/database.service';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { APP_ENV } from '../config/config.module';
import type { AppEnv } from '../config/env';
import { Public } from '../modules/policy/decorators';

export interface HealthResponse {
  status: 'ok';
  version: string;
  uptimeSeconds: number;
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    @Inject(APP_ENV) private readonly env: AppEnv,
    private readonly db: DatabaseService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Liveness and build information' })
  @ApiOkResponse({ description: 'Service is running' })
  getHealth(): HealthResponse {
    return {
      status: 'ok',
      version: this.env.APP_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
    };
  }

  /** Readiness: the database must answer. Used by monitors, not by Render's liveness check. */
  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Readiness: dependencies are reachable' })
  async getReady(): Promise<{ status: 'ready'; database: 'ok' | 'not_configured' }> {
    if (!this.db.configured) return { status: 'ready', database: 'not_configured' };
    try {
      await sql`select 1`.execute(this.db.kysely);
    } catch {
      throw new ServiceUnavailableException('Not ready');
    }
    return { status: 'ready', database: 'ok' };
  }
}
