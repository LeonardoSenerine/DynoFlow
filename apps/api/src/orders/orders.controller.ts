import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AuthUser, CurrentUser, Roles } from '../auth/decorators';
import {
  CreateOrderDto,
  ListOrdersQuery,
  SaveBudgetDto,
  UpdateOrderStatusDto,
} from './orders.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /** Cliente agenda uma puxada no dinamômetro. */
  @Roles('cliente', 'admin')
  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthUser) {
    return this.orders.create(user.uid, dto);
  }

  /** Agendamentos do próprio cliente. */
  @Roles('cliente', 'admin')
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.orders.listByOwner(user.uid);
  }

  @Roles('operador', 'admin')
  @Get()
  list(@Query() query: ListOrdersQuery) {
    return this.orders.list(query.status);
  }

  @Roles('operador', 'admin')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.orders.findOne(id);
  }

  @Roles('operador', 'admin')
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orders.updateStatus(id, dto.status, user.uid);
  }

  @Roles('operador', 'admin')
  @Put(':id/budget')
  saveBudget(@Param('id') id: string, @Body() dto: SaveBudgetDto) {
    return this.orders.saveBudget(id, dto);
  }
}
