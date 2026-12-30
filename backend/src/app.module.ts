import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { MasterModule } from './modules/master/master.module';
import { SalesModule } from './modules/sales/sales.module';
import { CashModule } from './modules/cash/cash.module';
import { PurchasesModule } from './modules/purchases/purchases.module';
import { PriceApprovalsModule } from './modules/price-approvals/price-approvals.module';
import { ReportsModule } from './modules/reports/reports.module';
import { MediaModule } from './modules/media/media.module';
import { UnitsModule } from './modules/units/units.module';
import { InstallmentsModule } from './modules/installments/installments.module';
import { AuditModule } from './modules/audit/audit.modul';
import { BonusesModule } from './modules/bonuses/bonuses.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: [
        join(__dirname, '..', '.env.local'),
        join(__dirname, '..', '.env'),
      ],
      validate: validateEnv,
    }),
    PrismaModule,
    HealthModule,
    AuthModule,
    UnitsModule,
    MasterModule,
    SalesModule,
    CashModule,
    PurchasesModule,
    PriceApprovalsModule,
    ReportsModule,
    MediaModule,
    InstallmentsModule,
    AuditModule,
    BonusesModule
  ],
  providers: [
    // Order matters: authenticate first, then enforce @Roles.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
