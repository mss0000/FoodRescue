// TODO: point this at a test database (separate DATABASE_URL) before running for real.
module.exports = {
  rootDir: '.',
  testRegex: '.*\\.e2e-spec\\.ts$',
  transform: { '^.+\\.ts$': 'ts-jest' },
};
