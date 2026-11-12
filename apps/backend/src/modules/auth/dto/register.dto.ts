import {
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsInt,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { UserRole } from '../../../common/enums';

export const PUBLIC_REGISTRATION_ROLES: UserRole[] = [
  UserRole.DONOR,
  UserRole.REGISTERED_ORGANISATION,
  UserRole.PUBLIC_USER,
];

export class RegisterDto {
  @IsString() @IsNotEmpty() name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsIn(PUBLIC_REGISTRATION_ROLES) role: UserRole;

  @ValidateIf((dto) => dto.role === UserRole.REGISTERED_ORGANISATION)
  @IsString() @IsNotEmpty()
  orgType?: string;

  @ValidateIf((dto) => dto.role === UserRole.REGISTERED_ORGANISATION)
  @IsString() @IsNotEmpty()
  contactPerson?: string;

  @ValidateIf((dto) => dto.role === UserRole.REGISTERED_ORGANISATION)
  @IsString() @IsNotEmpty()
  phone?: string;

  @ValidateIf((dto) => dto.role === UserRole.REGISTERED_ORGANISATION)
  @IsString() @IsNotEmpty()
  address?: string;

  @IsOptional() @IsString()
  licenseInfo?: string;

  @ValidateIf((dto) => dto.role === UserRole.REGISTERED_ORGANISATION)
  @IsInt() @Min(1)
  capacity?: number;

  @ValidateIf((dto) => dto.role === UserRole.REGISTERED_ORGANISATION)
  @IsArray() @ArrayNotEmpty() @IsIn(['VEG', 'NON_VEG'], { each: true })
  acceptedFoodTypes?: string[];

  @ValidateIf((dto) => dto.role === UserRole.REGISTERED_ORGANISATION)
  @IsArray() @ArrayNotEmpty()
  @IsIn(
    ['COOKED_MEALS', 'BAKERY', 'PRODUCE', 'PACKAGED_GOODS', 'DAIRY', 'BEVERAGES'],
    { each: true },
  )
  acceptedFoodCategories?: string[];
}
