import { IsArray, IsBoolean, IsDateString, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateDonationDto {
  @IsString() foodName: string;
  @IsString() category: string;
  @IsOptional() @IsString() description?: string;
  @IsNumber() @Min(0.1) quantity: number;
  @IsString() unit: string;
  @IsOptional() @IsNumber() numberOfServings?: number;
  @IsOptional() @IsString() foodType?: string; // VEG, NON_VEG

  @IsOptional() @IsDateString() preparedAt?: string;
  @IsDateString() expiryAt: string;

  @IsString() pickupAddress: string;
  @IsOptional() @IsDateString() availableFrom?: string;
  @IsOptional() @IsString() pickupAvailability?: string;
  @IsOptional() @IsString() handlingInstructions?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsBoolean() isUrgent?: boolean;
  @IsOptional() @IsString() urgencyLevel?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) imageUrls?: string[];
}
