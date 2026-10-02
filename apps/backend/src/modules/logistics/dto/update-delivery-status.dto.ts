import { IsEnum, IsOptional, IsString } from 'class-validator';
import { DeliveryStatus } from '../../../common/enums';

export class UpdateDeliveryStatusDto {
  @IsEnum(DeliveryStatus) status: DeliveryStatus;
  @IsOptional() @IsString() proofUrl?: string;
  @IsOptional() @IsString() notes?: string;
}
