import { IsEmail, IsIn, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../../common/enums';

export const PUBLIC_REGISTRATION_ROLES: UserRole[] = [
  UserRole.DONOR,
  UserRole.REGISTERED_ORGANISATION,
  UserRole.VOLUNTEER,
  UserRole.PUBLIC_USER,
];

export class RegisterDto {
  @IsString() @IsNotEmpty() name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(12) password: string;
  @IsIn(PUBLIC_REGISTRATION_ROLES) role: UserRole;
}
