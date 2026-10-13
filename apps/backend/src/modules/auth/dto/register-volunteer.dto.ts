import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

const VEHICLE_TYPES = ['CAR', 'VAN', 'MOTORCYCLE', 'BICYCLE'];

export class RegisterVolunteerDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsNotEmpty()
  identificationInfo: string;

  @IsBoolean()
  hasVehicle: boolean;

  @ValidateIf((dto) => dto.hasVehicle)
  @IsIn(VEHICLE_TYPES)
  vehicleType?: string;

  @ValidateIf((dto) => dto.hasVehicle)
  @IsString()
  @IsNotEmpty()
  vehicleCapacity?: string;
}
