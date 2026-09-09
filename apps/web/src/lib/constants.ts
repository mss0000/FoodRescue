export const USER_ROLES = {
  DONOR: 'DONOR',
  VOLUNTEER: 'VOLUNTEER',
  PUBLIC_USER: 'PUBLIC_USER',
  NGO_ADMIN: 'NGO_ADMIN',
  NGO_STAFF: 'NGO_STAFF',
  ORG_REPRESENTATIVE: 'ORG_REPRESENTATIVE',
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
} as const;

// TODO: import from packages/shared-types instead of duplicating once the build
// pipeline resolves workspace packages cleanly in Vite.
