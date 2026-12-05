import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { ZodValidationPipe } from '../../common/validation/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser, RequirePermissions } from '../policy/decorators';
import { postMessageSchema, type CaseThreadView, type PostMessageInput } from './messages.dto';
import { MessagesService } from './messages.service';

@ApiTags('messages')
@Controller()
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @RequirePermissions('case_message:read')
  @Get('cases/:caseId/messages')
  @ApiOperation({ summary: 'Read the shared message thread for one case' })
  thread(
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<CaseThreadView> {
    return this.messages.thread(user, caseId);
  }

  @RequirePermissions('case_message:write')
  @Post('cases/:caseId/messages')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Post a plain-text message to the shared case thread' })
  post(
    @Param('caseId', ParseUUIDPipe) caseId: string,
    @Body(new ZodValidationPipe(postMessageSchema)) body: PostMessageInput,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
  ): Promise<CaseThreadView> {
    return this.messages.post(user, caseId, body, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
