import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import type { Request } from 'express';
import { ZodValidationPipe } from '../../common/validation/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import type { RequestMeta } from '../auth/auth.service';
import { CurrentUser, RequirePermissions } from '../policy/decorators';
import {
  listNotificationsSchema,
  type ListNotificationsQuery,
  type NotificationView,
} from './notifications.dto';
import { NotificationsService } from './notifications.service';

const uuidParam = new ZodValidationPipe(z.string().uuid());

/**
 * Read-only view of the provider seam. The default `sms_mock` provider records
 * skipped outcomes and sends nothing; the UI must say so explicitly.
 */
@ApiTags('notifications')
@Controller()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @RequirePermissions('notification:read')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Get('notifications')
  @ApiOperation({
    summary: 'List append-only delivery outcomes for the current tenant',
    description: 'Recipient addresses are never returned. SMS mock sends nothing.',
  })
  list(
    @Query(new ZodValidationPipe(listNotificationsSchema)) query: ListNotificationsQuery,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<NotificationView[]> {
    return this.notifications.list(user.tenantId, { role: user.role, userId: user.userId }, query);
  }

  @RequirePermissions('notification:send')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('notifications/shipments/:id/sms')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Append a simulated SMS status update to the outbox',
    description: 'No SMS provider is called and no message is transmitted.',
  })
  queueStageSms(
    @Param('id', uuidParam) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ): Promise<NotificationView> {
    return this.notifications.queueStageSms(user.tenantId, user.userId, id, metaOf(req));
  }
}

function metaOf(req: Request): RequestMeta {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}
