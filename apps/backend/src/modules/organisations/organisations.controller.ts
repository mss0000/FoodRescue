import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { OrganisationsService } from './organisations.service';

@Controller('organisations')
export class OrganisationsController {
  constructor(private organisationsService: OrganisationsService) {}

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@CurrentUser() user: any) {
    return this.organisationsService.getProfile(user.id || user.userId);
  }

  @Get()
  list(@Query('status') status?: string) {
    return this.organisationsService.list(status);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.organisationsService.getProfile(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any) {
    return this.organisationsService.updateProfile(id, data);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/verify')
  verify(@Param('id') id: string, @Body('status') status: 'APPROVED' | 'REJECTED' | 'SUSPENDED') {
    return this.organisationsService.verify(id, status);
  }

  // --- Beneficiary Groups ---
  @Get(':id/beneficiaries')
  getBeneficiaries(@Param('id') id: string) {
    return this.organisationsService.getBeneficiaryGroups(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/beneficiaries')
  addBeneficiary(@Param('id') id: string, @Body() data: any) {
    return this.organisationsService.createBeneficiaryGroup(id, data);
  }

  // --- Food Requests ---
  @Get(':id/requirements')
  getRequirements(@Param('id') id: string) {
    return this.organisationsService.getRequirements(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/requirements')
  addRequirement(@Param('id') id: string, @Body() data: any) {
    return this.organisationsService.addRequirement(id, data);
  }

  // --- Confirm Delivery Receipt ---
  @UseGuards(JwtAuthGuard)
  @Post('deliveries/:deliveryId/confirm-receipt')
  confirmReceipt(
    @Param('deliveryId') deliveryId: string,
    @Body() body: { quantityReceived: number; receiptNotes?: string; organisationId?: string },
    @CurrentUser() user: any,
  ) {
    return this.organisationsService.confirmDeliveryReceipt(
      deliveryId,
      body.organisationId || user.id,
      body,
    );
  }

  // --- Record Distribution ---
  @UseGuards(JwtAuthGuard)
  @Post(':id/distributions')
  recordDistribution(@Param('id') id: string, @Body() data: any) {
    return this.organisationsService.recordDistribution(id, data);
  }
}
