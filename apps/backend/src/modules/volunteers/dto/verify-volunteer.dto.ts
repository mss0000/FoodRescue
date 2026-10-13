import { IsBoolean } from 'class-validator';

export class VerifyVolunteerDto {
  @IsBoolean()
  approve: boolean;
}
