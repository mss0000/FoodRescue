// FR11 — organisation raises a food request.
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { FoodType } from '@prisma/client';

export class CreateRequirementDto {
  @IsOptional() @IsEnum(FoodType) foodType?: FoodType;
  @IsInt() @Min(1) quantity: number;
  @IsOptional() @IsDateString() requiredBy?: string;
  @IsOptional() @IsInt() priority?: number;
  @IsOptional() @IsString() specialNotes?: string;
}
