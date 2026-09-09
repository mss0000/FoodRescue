import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('NGO_ADMIN', 'PLATFORM_ADMIN')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('summary')
  summary() {
    return this.reportsService.summary();
  }
}
