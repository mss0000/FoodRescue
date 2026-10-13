import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

// POST /organisations/deliveries/:deliveryId/confirm-receipt
// quantityReceived must be a non-negative number — inline @Body types previously
// bypassed the ValidationPipe entirely.
export class ConfirmReceiptDto {
  @IsNumber()
  @Min(0)
  quantityReceived: number;

  @IsOptional()
  @IsString()
  receiptNotes?: string;
}
