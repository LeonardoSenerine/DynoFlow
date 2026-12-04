import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './auth/auth.guard';
import { BudgetsModule } from './budgets/budgets.module';
import { DynoReportsModule } from './dyno-reports/dyno-reports.module';
import { FirebaseModule } from './firebase/firebase.module';
import { HealthController } from './health.controller';
import { OrdersModule } from './orders/orders.module';
import { StatsModule } from './stats/stats.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FirebaseModule,
    UsersModule,
    OrdersModule,
    BudgetsModule,
    DynoReportsModule,
    StatsModule,
  ],
  controllers: [HealthController],
  providers: [
    // Toda rota exige login, salvo as marcadas com @Public().
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
