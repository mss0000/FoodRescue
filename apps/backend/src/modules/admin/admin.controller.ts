import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminService } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('users')
  listUsers(@Query('role') role?: string) {
    return this.adminService.listUsers(role);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('users/:id/status')
  updateUserStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.adminService.updateUserStatus(id, status);
  }

  @Get('verifications')
  listVerifications() {
    return this.adminService.listVerifications();
  }

  @Get('complaints')
  listComplaints() {
    return this.adminService.listComplaints();
  }

  @UseGuards(JwtAuthGuard)
  @Patch('complaints/:id')
  updateComplaint(
    @Param('id') id: string,
    @Body() body: { status: string; adminNotes?: string },
  ) {
    return this.adminService.updateComplaint(id, body.status, body.adminNotes);
  }

  @Get('audit-logs')
  listAuditLogs() {
    return this.adminService.listAuditLogs();
  }
}
