// FR15 — free-path reservation.
import { IsNumber, IsString, Min } from 'class-validator';

export class CreateClaimDto {
  @IsString() listingId: string;
  @IsNumber() @Min(0.1) quantity: number;
}
