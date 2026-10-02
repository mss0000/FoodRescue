// FR4 — NGO accept/reject decision.
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class VerifyDonationDto {
  @IsBoolean() accept: boolean;
  @IsOptional() @IsString() rejectionReason?: string; // required in service logic if accept = false
}
