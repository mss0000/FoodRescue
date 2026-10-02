// FR1 / FR9 — registered organisation onboarding.
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegisterOrganisationDto {
  @IsString() @IsNotEmpty() name: string;
  @IsString() orgType: string; // orphanage / old-age home / shelter / community centre / other
  @IsString() contactPerson: string;
  @IsString() phone: string;
  @IsString() address: string;
  @IsOptional() @IsString() licenseInfo?: string;
  @IsOptional() @IsInt() capacity?: number;
}
