import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { OrganisationsService } from './organisations.service';
import { ConfirmReceiptDto } from './dto/confirm-receipt.dto';
import { RecordDistributionDto } from './dto/record-distribution.dto';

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

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.REGISTERED_ORGANISATION)
  @Get('available-food')
  listAvailableFood(@CurrentUser() user: any) {
    return this.organisationsService.listAvailableFood(user.id || user.userId);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.organisationsService.getProfile(id);
  }

  // An org user may edit only their OWN profile (ownership enforced in the
  // service); only NGO/admin staff may edit any other organisation.
  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any, @CurrentUser() user: any) {
    return this.organisationsService.updateProfile(id, data, user);
  }

  // Verifying organisations is a privileged NGO/admin action — previously any
  // authenticated user could approve their own organisation (privilege escalation).
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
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
  addBeneficiary(
    @Param('id') id: string,
    @Body() data: any,
    @CurrentUser() user: any,
  ) {
    return this.organisationsService.createBeneficiaryGroup(id, data, user);
  }

  // --- Food Requests ---
  @Get(':id/requirements')
  getRequirements(@Param('id') id: string) {
    return this.organisationsService.getRequirements(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/requirements')
  addRequirement(
    @Param('id') id: string,
    @Body() data: any,
    @CurrentUser() user: any,
  ) {
    return this.organisationsService.addRequirement(id, data, user);
  }

  // --- Confirm Delivery Receipt ---
  // The receiving organisation is derived from the authenticated caller — the
  // body organisationId is no longer trusted (previously spoofable IDOR), and
  // the DTO validates quantities.
  @UseGuards(JwtAuthGuard)
  @Post('deliveries/:deliveryId/confirm-receipt')
  confirmReceipt(
    @Param('deliveryId') deliveryId: string,
    @Body() body: ConfirmReceiptDto,
    @CurrentUser() user: any,
  ) {
    return this.organisationsService.confirmDeliveryReceipt(deliveryId, body, user);
  }

  // --- Record Distribution ---
  @UseGuards(JwtAuthGuard)
  @Post(':id/distributions')
  recordDistribution(
    @Param('id') id: string,
    @Body() body: RecordDistributionDto,
    @CurrentUser() user: any,
  ) {
    return this.organisationsService.recordDistribution(id, body, user);
  }
}
