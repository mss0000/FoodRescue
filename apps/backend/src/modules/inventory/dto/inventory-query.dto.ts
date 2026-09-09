// FR19 — search dimensions for NGO-side inventory browsing (expiring soon, unallocated...).
import { IsOptional, IsBooleanString, IsNumberString } from 'class-validator';

export class InventoryQueryDto {
  @IsOptional() @IsBooleanString() unallocatedOnly?: string;
  @IsOptional() @IsNumberString() expiringWithinMinutes?: string;
}
