import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';
import { AdminService, AdminActor } from './admin.service';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { UpdateAdminUserDto } from './dto/update-admin-user.dto';
import { UpdateUserVerificationDto } from './dto/update-user-verification.dto';
import { IssuePasswordResetCodeDto } from './dto/issue-password-reset-code.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('users')
  listUsers(@Query('role') role?: string) {
    return this.adminService.listUsers(role);
  }

  @Get('password-reset-requests')
  listPasswordResetRequests() {
    return this.adminService.listPasswordResetRequests();
  }

  @Post('password-reset-requests/:id/issue')
  issuePasswordResetCode(
    @Param('id') id: string,
    @Body() body: IssuePasswordResetCodeDto,
    @CurrentUser() actor: AdminActor,
  ) {
    return this.adminService.issuePasswordResetCode(id, body.identityVerified, actor);
  }

  @Get('users/:id/activity')
  listUserActivity(@Param('id') id: string) {
    return this.adminService.listUserActivity(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('users/:id/status')
  updateUserStatus(
    @Param('id') id: string,
    @Body() body: UpdateUserStatusDto,
    @CurrentUser() actor: AdminActor,
  ) {
    return this.adminService.updateUserStatus(id, body.status, actor);
  }

  @Patch('users/:id')
  updateUser(@Param('id') id: string, @Body() body: UpdateAdminUserDto, @CurrentUser() actor: AdminActor) {
    return this.adminService.updateUser(id, body, actor);
  }

  @Patch('users/:id/verification')
  updateUserVerification(@Param('id') id: string, @Body() body: UpdateUserVerificationDto, @CurrentUser() actor: AdminActor) {
    return this.adminService.updateUserVerification(id, body.status, actor);
  }

  @Delete('users/:id')
  deleteUser(@Param('id') id: string, @CurrentUser() actor: AdminActor) {
    return this.adminService.deleteUser(id, actor);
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
  listAuditLogs(@Query('userId') userId?: string) {
    return this.adminService.listAuditLogs(userId);
  }
}
