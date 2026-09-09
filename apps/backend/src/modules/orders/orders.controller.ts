import { Controller, Get, Patch, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { OrdersService } from './orders.service';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('NGO_ADMIN', 'NGO_STAFF')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Get()
  listAll() {
    return this.ordersService.listAll();
  }

  @Patch(':id/picked-up')
  markPickedUp(@Param('id') id: string) {
    return this.ordersService.markPickedUp(id);
  }
}
