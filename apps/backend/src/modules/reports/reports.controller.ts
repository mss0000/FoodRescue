import { Controller, Get, Param } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { Public } from '../../common/decorators/public.decorator';

@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('impact')
  @Public()
  getImpact() {
    return this.reportsService.getImpactSummary();
  }

  @Get('traceability/:donationId')
  @Public()
  getTraceability(@Param('donationId') donationId: string) {
    return this.reportsService.getDonationTraceability(donationId);
  }
}
