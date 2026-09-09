import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { InventoryService } from './inventory.service';
import { InventoryQueryDto } from './dto/inventory-query.dto';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('NGO_ADMIN', 'NGO_STAFF')
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Get()
  listAvailable(@Query() query: InventoryQueryDto) {
    if (query.expiringWithinMinutes) {
      return this.inventoryService.listExpiringWithin(Number(query.expiringWithinMinutes));
    }
    return this.inventoryService.listAvailable();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.inventoryService.getById(id);
  }
}
