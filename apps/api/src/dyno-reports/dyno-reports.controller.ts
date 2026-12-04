import { Body, Controller, Get, Post } from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import { CreateDynoReportDto } from './dyno-reports.dto';
import { DynoReportsService } from './dyno-reports.service';

@Roles('operador', 'admin')
@Controller('dyno-reports')
export class DynoReportsController {
  constructor(private readonly reports: DynoReportsService) {}

  @Get()
  list() {
    return this.reports.list();
  }

  @Post()
  create(@Body() dto: CreateDynoReportDto, @CurrentUser() user: AuthUser) {
    return this.reports.create(dto, user.uid);
  }
}
