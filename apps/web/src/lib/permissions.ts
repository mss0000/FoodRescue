import { USER_ROLES } from './constants';

export const ROLE_HOME: Record<string, string> = {
  [USER_ROLES.DONOR]: '/donor',
  [USER_ROLES.CENTRAL_NGO]: '/ngo',
  [USER_ROLES.REGISTERED_ORGANISATION]: '/organisation',
  [USER_ROLES.VOLUNTEER]: '/volunteer',
  [USER_ROLES.PUBLIC_USER]: '/marketplace',
  [USER_ROLES.PLATFORM_ADMIN]: '/admin',
  // Backward compatibility
  NGO_ADMIN: '/ngo',
  NGO_STAFF: '/ngo',
  ORG_REPRESENTATIVE: '/organisation',
};
