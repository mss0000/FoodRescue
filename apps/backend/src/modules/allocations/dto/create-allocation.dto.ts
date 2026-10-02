import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateAllocationDto {
  @IsString() inventoryItemId: string;
  @IsString() organisationId: string;
  @IsNumber() @Min(0.1) quantity: number;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsString() requestId?: string;
  @IsOptional() @IsNumber() matchScore?: number;
}
