import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';
import { DeliveryService } from './delivery.service';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto';
import { AssignVolunteerDto } from './dto/assign-volunteer.dto';
import { UploadProofDto } from './dto/upload-proof.dto';

@Controller('deliveries')
export class LogisticsController {
  constructor(private deliveryService: DeliveryService) {}

  // Full delivery ledger is staff-only.
  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  listAll(@Query('status') status?: string) {
    return this.deliveryService.listAll(status);
  }

  @Get('available')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VOLUNTEER)
  listAvailable(@CurrentUser() user: any) {
    const userId = user.userId || user.id;
    return this.deliveryService.assertCanBrowseTasks(userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VOLUNTEER)
  @Get('my-tasks')
  listMyTasks(@CurrentUser() user: any) {
    return this.deliveryService.listForVolunteer(user.id || user.userId);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.deliveryService.getById(id);
  }

  // Only the Central NGO / Platform Admin may assign a volunteer to a delivery.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Post(':id/assign-volunteer')
  assignVolunteer(@Param('id') id: string, @Body() body: AssignVolunteerDto) {
    return this.deliveryService.assignVolunteer(id, body.volunteerId, body.notes);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VOLUNTEER, UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Post('assignments/:assignmentId/respond')
  respondToTask(
    @Param('assignmentId') assignmentId: string,
    @Body('accept') accept: boolean,
    @CurrentUser() user: any,
  ) {
    return this.deliveryService.respondToTask(assignmentId, accept, user);
  }

  // Status changes are limited to volunteers (own deliveries only) and staff;
  // the state machine is enforced in the service.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VOLUNTEER, UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() body: UpdateDeliveryStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.deliveryService.updateStatus(id, body.status, body.notes, user);
  }

  // The uploader is derived from the authenticated caller — body.volunteerId is
  // no longer trusted.
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.VOLUNTEER, UserRole.CENTRAL_NGO, UserRole.PLATFORM_ADMIN)
  @Post(':id/proof')
  uploadProof(
    @Param('id') id: string,
    @Body() body: UploadProofDto,
    @CurrentUser() user: any,
  ) {
    return this.deliveryService.uploadProofOfDelivery(
      id,
      user,
      body.fileUrl,
      body.notes,
      body.signatureName,
    );
  }
}
