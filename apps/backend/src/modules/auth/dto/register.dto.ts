// FR1 — shared fields for donor/volunteer/org registration.
// TODO: split role-specific extra fields (donorType, vehicleInfo, orgType, etc.) into
// their own DTOs once donors/organisations modules validate their own profile creation.
import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { UserRole } from '../../../common/enums';

export class RegisterDto {
  @IsString() @IsNotEmpty() name: string;
  @IsEmail() email: string;
  @IsString() @IsNotEmpty() phone: string;
  @IsString() @MinLength(8) password: string;
  @IsEnum(UserRole) role: UserRole;
}
