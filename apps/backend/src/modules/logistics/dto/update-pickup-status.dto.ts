import { IsEnum, IsOptional, IsNumber, IsString } from 'class-validator';
import { PickupStatus } from '@prisma/client';

export class UpdatePickupStatusDto {
  @IsEnum(PickupStatus) status: PickupStatus;
  @IsOptional() @IsNumber() quantityCollected?: number;
  @IsOptional() @IsString() proofUrl?: string;
}
