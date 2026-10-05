import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

// POST /deliveries/:id/proof
export class UploadProofDto {
  @IsString()
  @IsNotEmpty()
  fileUrl: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  signatureName?: string;
}
