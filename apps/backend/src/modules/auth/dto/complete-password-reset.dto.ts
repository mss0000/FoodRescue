import { IsString, Matches, MinLength } from 'class-validator';

export class CompletePasswordResetDto {
  @IsString()
  @MinLength(32)
  token: string;

  @IsString()
  @MinLength(12)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'password must contain an uppercase letter, a lowercase letter, and a number',
  })
  password: string;
}
