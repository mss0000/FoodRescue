// FR14 — NGO publishes remaining surplus inventory to the public.
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ListingMode } from '@prisma/client';

export class CreateListingDto {
  @IsString() inventoryItemId: string;
  @IsEnum(ListingMode) mode: ListingMode;
  @IsOptional() @IsNumber() @Min(0) pricePerUnit?: number; // required when mode = LOW_COST
  @IsNumber() @Min(0.1) quantity: number;
  @IsDateString() availableUntil: string;
  @IsOptional() @IsNumber() maxPerUser?: number;
}
