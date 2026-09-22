import { Controller, Get, Param } from '@nestjs/common';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('impact')
  getImpact() {
    return this.reportsService.getImpactSummary();
  }

  @Get('traceability/:donationId')
  getTraceability(@Param('donationId') donationId: string) {
    return this.reportsService.getDonationTraceability(donationId);
  }
}
