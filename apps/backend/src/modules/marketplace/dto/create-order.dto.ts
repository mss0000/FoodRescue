// FR15 — paid-path reservation.
import { IsNumber, IsString, Min } from 'class-validator';

export class CreateOrderDto {
  @IsString() listingId: string;
  @IsNumber() @Min(0.1) quantity: number;
}
