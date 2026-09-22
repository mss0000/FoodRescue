import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { FoodType } from '../../../common/enums';

export class CreateRequirementDto {
  @IsOptional() @IsEnum(FoodType) foodType?: FoodType;
  @IsInt() @Min(1) quantity: number;
  @IsOptional() @IsDateString() requiredBy?: string;
  @IsOptional() @IsString() priority?: string;
  @IsOptional() @IsString() specialNotes?: string;
}
