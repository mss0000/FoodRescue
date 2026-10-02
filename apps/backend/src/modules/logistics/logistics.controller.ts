import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DeliveryService } from './delivery.service';

@Controller('deliveries')
export class LogisticsController {
  constructor(private deliveryService: DeliveryService) {}

  @Get()
  listAll(@Query('status') status?: string) {
    return this.deliveryService.listAll(status);
  }

  @Get('available')
  listAvailable() {
    return this.deliveryService.listAvailableForVolunteers();
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-tasks')
  listMyTasks(@CurrentUser() user: any) {
    return this.deliveryService.listForVolunteer(user.id || user.userId);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.deliveryService.getById(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/assign-volunteer')
  assignVolunteer(
    @Param('id') id: string,
    @Body() body: { volunteerId: string; notes?: string },
  ) {
    return this.deliveryService.assignVolunteer(id, body.volunteerId, body.notes);
  }

  @UseGuards(JwtAuthGuard)
  @Post('assignments/:assignmentId/respond')
  respondToTask(
    @Param('assignmentId') assignmentId: string,
    @Body('accept') accept: boolean,
  ) {
    return this.deliveryService.respondToTask(assignmentId, accept);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string; notes?: string },
  ) {
    return this.deliveryService.updateStatus(id, body.status, body.notes);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/proof')
  uploadProof(
    @Param('id') id: string,
    @Body() body: { fileUrl: string; notes?: string; signatureName?: string; volunteerId?: string },
    @CurrentUser() user: any,
  ) {
    return this.deliveryService.uploadProofOfDelivery(
      id,
      body.volunteerId || user.id,
      body.fileUrl,
      body.notes,
      body.signatureName,
    );
  }
}
