import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { StorageModule } from './storage/storage.module';
import { AccessGuard } from './modules/policy/access.guard';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { CasesModule } from './modules/cases/cases.module';
import { MessagesModule } from './modules/messages/messages.module';
import { ComplianceModule } from './modules/compliance/compliance.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { GuidanceModule } from './modules/guidance/guidance.module';
import { HandoffModule } from './modules/handoff/handoff.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RequirementsModule } from './modules/requirements/requirements.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { ShipmentsModule } from './modules/shipments/shipments.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { UsersModule } from './modules/users/users.module';

/**
 * Root module. Guard order matters: throttling runs before authentication so
 * the login endpoint is protected from brute force.
 *
 * Phase 2+ modules (shipments, documents, tariffs, quotes, invoices, exports,
 * notifications, public_status, files, jobs) land here. The `integrations/`
 * boundary stays empty until an ASYCUDA/ZRA link is explicitly approved.
 */
@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    StorageModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    AuditModule,
    AppointmentsModule,
    NotificationsModule,
    AuthModule,
    TenantsModule,
    UsersModule,
    ShipmentsModule,
    CasesModule,
    MessagesModule,
    ComplianceModule,
    DocumentsModule,
    RequirementsModule,
    GuidanceModule,
    BillingModule,
    ReviewsModule,
    HandoffModule,
    LoyaltyModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}
