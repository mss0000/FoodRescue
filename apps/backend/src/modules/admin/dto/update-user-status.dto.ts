import { IsIn, IsNotEmpty, IsString } from 'class-validator';

// PATCH /admin/users/:id/status — the only account statuses an administrator may set.
// ACTIVE, PENDING_VERIFICATION and SUSPENDED mirror the User.status comment in schema.prisma.
export const ADMIN_ASSIGNABLE_USER_STATUSES: string[] = [
  'ACTIVE',
  'PENDING_VERIFICATION',
  'SUSPENDED',
];

export class UpdateUserStatusDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(ADMIN_ASSIGNABLE_USER_STATUSES, {
    message: `status must be one of: ${ADMIN_ASSIGNABLE_USER_STATUSES.join(', ')}`,
  })
  status: string;
}