import { Module } from '@nestjs/common';
import { DynoReportsController } from './dyno-reports.controller';
import { DynoReportsService } from './dyno-reports.service';

@Module({
  controllers: [DynoReportsController],
  providers: [DynoReportsService],
})
export class DynoReportsModule {}
