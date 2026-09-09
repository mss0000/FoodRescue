// FR3 — required fields for a donor creating a donation listing.
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { FoodType } from '@prisma/client';

export class CreateDonationDto {
  @IsString() foodName: string;
  @IsString() category: string;
  @IsNumber() @Min(0.1) quantity: number;
  @IsString() unit: string;
  @IsEnum(FoodType) foodType: FoodType;

  @IsOptional() @IsDateString() preparedAt?: string;
  @IsDateString() availableFrom: string;
  @IsDateString() expiryAt: string;

  @IsString() pickupAddress: string;
  @IsOptional() @IsNumber() pickupLat?: number;
  @IsOptional() @IsNumber() pickupLng?: number;
  @IsOptional() @IsString() notes?: string;

  // TODO: images — uploaded separately via uploads module, then attach DonationImage
  // rows referencing this donation's id (imageUrls?: string[] once that flow exists).
}
