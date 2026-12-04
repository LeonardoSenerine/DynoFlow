import { Controller, Get, Param, Patch } from '@nestjs/common';
import { Roles } from '../auth/decorators';
import { BudgetsService } from './budgets.service';

@Roles('admin')
@Controller('budgets')
export class BudgetsController {
  constructor(private readonly budgets: BudgetsService) {}

  @Get()
  list() {
    return this.budgets.list();
  }

  @Patch(':id/send')
  send(@Param('id') id: string) {
    return this.budgets.send(id);
  }
}
