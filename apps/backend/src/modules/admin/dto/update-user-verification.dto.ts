import { IsIn, IsString } from 'class-validator';

export class UpdateUserVerificationDto {
  @IsString()
  @IsIn(['APPROVED', 'REJECTED', 'SUSPENDED', 'VERIFIED', 'PENDING'])
  status: string;
}
