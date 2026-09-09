// FR10 — NGO allocates inventory to a registered organisation.
import { IsNumber, IsString, Min } from 'class-validator';

export class CreateAllocationDto {
  @IsString() inventoryItemId: string;
  @IsString() organisationId: string;
  @IsNumber() @Min(0.1) quantity: number;
}
