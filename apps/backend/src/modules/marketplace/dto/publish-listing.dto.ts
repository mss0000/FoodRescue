import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Min } from 'class-validator';

// POST /public-listings
// Previously `@Body() body: any`, which the ValidationPipe skips entirely — a
// negative `quantity` therefore passed and (via Prisma `decrement`) minted stock.
export class PublishListingDto {
  @IsString()
  @IsNotEmpty()
  inventoryItemId: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsIn(['FREE', 'LOW_COST'])
  mode: 'FREE' | 'LOW_COST';

  @IsOptional()
  @IsNumber()
  @Min(0)
  pricePerUnit?: number;

  @IsNumber()
  @Min(0.01)
  quantity: number;

  @IsOptional()
  @IsString()
  unit?: string;

  // Accepts both `datetime-local` values ("2026-01-01T12:30") and full ISO strings.
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/)
  availableUntil: string;

  @IsOptional()
  @IsString()
  pickupAddress?: string;

  @IsOptional()
  @IsString()
  pickupInstructions?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxPerUser?: number;
}
