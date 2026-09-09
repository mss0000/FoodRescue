// FR2 — login by email OR phone; resolved in auth.service.ts / local.strategy.ts.
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsString() @IsNotEmpty() identifier: string;
  @IsString() @IsNotEmpty() password: string;
}
