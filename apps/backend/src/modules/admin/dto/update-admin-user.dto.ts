import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateAdminUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string | null;

  @IsOptional()
  @IsString()
  donorOrganizationName?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(['RESTAURANT', 'SUPERMARKET', 'HOTEL', 'CATERER', 'INDIVIDUAL', 'EVENT'])
  donorType?: string;

  @IsOptional()
  @IsString()
  donorAddress?: string | null;

  @IsOptional()
  @IsString()
  donorContactPerson?: string | null;

  @IsOptional()
  @IsString()
  organisationName?: string;

  @IsOptional()
  @IsString()
  @IsIn(['ORPHANAGE', 'SHELTER', 'COMMUNITY_CENTRE', 'CHARITY', 'SOUP_KITCHEN', 'OTHER'])
  organisationType?: string;

  @IsOptional()
  @IsString()
  organisationContactPerson?: string;

  @IsOptional()
  @IsString()
  organisationPhone?: string | null;

  @IsOptional()
  @IsString()
  organisationAddress?: string;

  @IsOptional()
  @IsString()
  organisationLicenseInfo?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(1)
  organisationCapacity?: number;

  @IsOptional()
  @IsString()
  volunteerIdentificationInfo?: string | null;

  @IsOptional()
  @IsBoolean()
  volunteerHasVehicle?: boolean;

  @IsOptional()
  @IsString()
  @IsIn(['CAR', 'VAN', 'MOTORCYCLE', 'BICYCLE', 'ON_FOOT'])
  volunteerVehicleType?: string | null;

  @IsOptional()
  @IsString()
  volunteerVehicleCapacity?: string | null;

  @IsOptional()
  @IsBoolean()
  volunteerIsAvailable?: boolean;

  @IsOptional()
  @IsString()
  publicAddress?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(['OPERATIONS', 'INVENTORY', 'LOGISTICS', 'MANAGEMENT'])
  ngoDepartment?: string | null;
}
