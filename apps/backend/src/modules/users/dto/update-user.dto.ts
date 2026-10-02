// TODO: expand once profile-editing UI exists (name/phone change, password change flow).
import { IsOptional, IsString } from 'class-validator';

export class UpdateUserDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() phone?: string;
}
