import { Controller, Get } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { StatsService } from './stats.service';

@Controller('stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  /** Números reais para a visão geral do painel. */
  @Roles('operador', 'admin')
  @Get('overview')
  overview(@CurrentUser() user: AuthUser) {
    return this.stats.overview(user.profile?.role === 'admin');
  }
}
