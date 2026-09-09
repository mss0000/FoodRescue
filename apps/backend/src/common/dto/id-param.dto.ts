// Shared param DTO for routes like GET /donations/:id — validates the id is a UUID.
import { IsUUID } from 'class-validator';

export class IdParamDto {
  @IsUUID() id: string;
}
