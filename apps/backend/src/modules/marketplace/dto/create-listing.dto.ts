import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ListingMode } from '../../../common/enums';

export class CreateListingDto {
  @IsString() inventoryItemId: string;
  @IsEnum(ListingMode) mode: ListingMode;
  @IsOptional() @IsNumber() @Min(0) pricePerUnit?: number;
  @IsNumber() @Min(0.1) quantity: number;
  @IsDateString() availableUntil: string;
  @IsOptional() @IsNumber() maxPerUser?: number;
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsString() pickupAddress?: string;
  @IsOptional() @IsString() pickupInstructions?: string;
}
