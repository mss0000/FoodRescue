// Unit test config. Specs live in this folder (test/unit/*.spec.ts) — the previous
// rootDir ('../../src') discovered zero tests and `npm test` exited 1.
// TODO: add module name mapping / coverage thresholds as the test suite grows.
module.exports = {
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  setupFiles: ['reflect-metadata'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/../../tsconfig.json' }],
  },
};
