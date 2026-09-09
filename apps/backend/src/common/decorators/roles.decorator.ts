// Usage: @Roles('NGO_ADMIN', 'NGO_STAFF') above a controller/handler, paired with RolesGuard.
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
