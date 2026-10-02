// NGO Operator adds a staff member to the dashboard (SRS section 5 — NGO Operator/Staff
// are permissions inside the one Central NGO, not separate organisations).
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class AddStaffDto {
  @IsUUID() userId: string; // must already be a registered User with role NGO_STAFF/NGO_ADMIN
  @IsOptional() @IsString() department?: string; // e.g. OPERATIONS, INVENTORY, LOGISTICS
}
