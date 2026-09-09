// FR1 — extra volunteer fields beyond the shared User row.
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateVolunteerProfileDto {
  @IsString() identificationInfo: string; // TODO: replace with structured KYC + doc upload ref
  @IsOptional() @IsBoolean() hasVehicle?: boolean;
  @IsOptional() @IsString() vehicleInfo?: string;
}
