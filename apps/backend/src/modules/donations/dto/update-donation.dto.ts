// Donor edits their own donation — only while status is still CREATED/PENDING_VERIFICATION.
// TODO: enforce that status check inside donations.service.ts update().
import { PartialType } from '@nestjs/mapped-types';
import { CreateDonationDto } from './create-donation.dto';

export class UpdateDonationDto extends PartialType(CreateDonationDto) {}
