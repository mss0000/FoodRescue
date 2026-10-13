// E2E config. The spec provisions its own throwaway SQLite database
// (prisma/test-e2e.db via `prisma db push`) so the dev shareplate.db is never touched.
module.exports = {
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '.*\\.e2e-spec\\.ts$',
  testTimeout: 60000,
  setupFiles: ['reflect-metadata'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/../../tsconfig.json' }],
  },
};
