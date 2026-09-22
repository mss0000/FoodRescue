import { IsOptional, IsNumber, IsString } from 'class-validator';

export class UpdatePickupStatusDto {
  @IsString() status: string;
  @IsOptional() @IsNumber() quantityCollected?: number;
  @IsOptional() @IsString() proofUrl?: string;
}
