// Maps a role to its default landing route. Used by ProtectedRoute (TODO) and post-login redirect.
import { USER_ROLES } from './constants';

export const ROLE_HOME: Record<string, string> = {
  [USER_ROLES.DONOR]: '/donor',
  [USER_ROLES.NGO_ADMIN]: '/ngo',
  [USER_ROLES.NGO_STAFF]: '/ngo',
  [USER_ROLES.ORG_REPRESENTATIVE]: '/organisation',
  [USER_ROLES.VOLUNTEER]: '/volunteer',
  [USER_ROLES.PUBLIC_USER]: '/',
  [USER_ROLES.PLATFORM_ADMIN]: '/admin',
};
