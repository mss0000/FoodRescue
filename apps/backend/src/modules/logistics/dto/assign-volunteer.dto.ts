import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

// POST /deliveries/:id/assign-volunteer
export class AssignVolunteerDto {
  @IsString()
  @IsNotEmpty()
  volunteerId: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
