import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { InventoryService } from './inventory.service';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';

@Controller('inventory')
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Get()
  list(@Query('expiringWithinMinutes') expiringMinutes?: string, @Query('availableOnly') availableOnly?: string) {
    if (expiringMinutes) {
      return this.inventoryService.listExpiringWithin(Number(expiringMinutes));
    }
    if (availableOnly === 'true') {
      return this.inventoryService.listAvailable();
    }
    return this.inventoryService.findAll();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.inventoryService.getById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Post(':id/adjust')
  adjust(
    @Param('id') id: string,
    @Body() body: { type: 'DAMAGED' | 'EXPIRED' | 'ADJUSTMENT'; quantity: number; note: string },
  ) {
    return this.inventoryService.adjust(id, body.type, body.quantity, body.note);
  }
}
