// Usage: @Public() on a route to skip auth when JwtAuthGuard is later registered as a
// global APP_GUARD. Not required while guards are applied per-controller, but added now
// so the migration to "auth by default" doesn't require touching every route.
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
