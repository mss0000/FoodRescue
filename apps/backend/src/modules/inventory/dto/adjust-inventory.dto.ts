import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

// POST /inventory/:id/adjust
// Previously declared as an inline object type, which the ValidationPipe treats
// as `Object` and skips entirely — so `quantity` was never checked and a negative
// value flowed straight into a Prisma `decrement`, effectively minting stock.
export class AdjustInventoryDto {
  @IsIn(['DAMAGED', 'EXPIRED', 'ADJUSTMENT'])
  type: 'DAMAGED' | 'EXPIRED' | 'ADJUSTMENT';

  @IsNumber()
  @Min(0.01)
  quantity: number;

  @IsOptional()
  @IsString()
  note?: string;
}
