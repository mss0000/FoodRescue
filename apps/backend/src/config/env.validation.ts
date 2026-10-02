// Fails fast on boot if required env vars are missing/malformed, instead of failing
// later on the first DB query or JWT sign. Wired into ConfigModule.forRoot({ validate }).
import { plainToInstance } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumberString, IsOptional, IsString, MinLength, validateSync } from 'class-validator';

class EnvVars {
  @IsNumberString() @IsOptional() PORT?: string;

  @IsString() @IsNotEmpty() DATABASE_URL: string;

  @IsString() @IsOptional() REDIS_URL?: string;

  @IsString() @IsNotEmpty() @MinLength(32) JWT_SECRET: string;
  @IsString() @IsOptional() JWT_EXPIRES_IN?: string;

  @IsOptional() @IsIn(['true', 'false']) ENABLE_DEMO_AUTH?: string;

  @IsOptional() @IsIn(['local', 's3']) UPLOADS_PROVIDER?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvVars, config, { enableImplicitConversion: true });
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    // TODO: pretty-print `errors` instead of dumping the raw class-validator array
    throw new Error(`Invalid environment variables: ${JSON.stringify(errors)}`);
  }
  return validated;
}
