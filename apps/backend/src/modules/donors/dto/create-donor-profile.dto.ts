// FR1 — extra donor fields beyond the shared User row.
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateDonorProfileDto {
  @IsString() @IsNotEmpty() donorType: string; // e.g. restaurant, household, event, caterer
}
