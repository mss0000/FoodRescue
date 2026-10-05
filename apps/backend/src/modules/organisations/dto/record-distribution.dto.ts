import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

// POST /organisations/:id/distributions
export class RecordDistributionDto {
  @IsOptional()
  @IsString()
  deliveryId?: string;

  @IsOptional()
  @IsString()
  beneficiaryGroupId?: string;

  @IsNumber()
  @Min(0)
  quantityReceived: number;

  @IsNumber()
  @Min(0)
  quantityDistributed: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  quantityRemaining?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  quantityDamaged?: number;

  @IsNumber()
  @Min(0)
  numberOfBeneficiaries: number;

  @IsOptional()
  @IsString()
  distributionNotes?: string;
}
