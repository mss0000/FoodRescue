import { Body, Controller, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { LogisticsService } from './logistics.service';
import { UpdatePickupStatusDto } from './dto/update-pickup-status.dto';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto';

@Controller('logistics')
export class LogisticsController {
  constructor(private logistics: LogisticsService) {}

  // FR6
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Post('pickups/:donationId/assign')
  assignPickup(@Param('donationId') donationId: string) {
    return this.logistics.pickups.assignVolunteer(donationId);
  }

  // FR7
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VOLUNTEER')
  @Patch('pickups/:pickupId/status')
  updatePickupStatus(@Param('pickupId') pickupId: string, @Body() dto: UpdatePickupStatusDto) {
    return this.logistics.pickups.updateStatus(pickupId, dto);
  }

  // FR12
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Post('deliveries/:allocationId')
  createDelivery(@Param('allocationId') allocationId: string, @Body() body: { organisationId: string }) {
    return this.logistics.deliveries.create(allocationId, body.organisationId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('NGO_ADMIN', 'NGO_STAFF')
  @Post('deliveries/:deliveryId/assign')
  assignDelivery(@Param('deliveryId') deliveryId: string, @Body() body: { volunteerId: string }) {
    return this.logistics.deliveries.assignVolunteer(deliveryId, body.volunteerId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('VOLUNTEER')
  @Patch('deliveries/:deliveryId/status')
  updateDeliveryStatus(@Param('deliveryId') deliveryId: string, @Body() dto: UpdateDeliveryStatusDto) {
    return this.logistics.deliveries.updateStatus(deliveryId, dto);
  }

  // BR8
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORG_REPRESENTATIVE')
  @Patch('deliveries/:deliveryId/confirm-receipt')
  confirmReceipt(@Param('deliveryId') deliveryId: string) {
    return this.logistics.deliveries.confirmReceipt(deliveryId);
  }
}
