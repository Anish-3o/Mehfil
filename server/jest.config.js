/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  // Sets test env vars (fake WhatsApp, Sarvam and Claude keys) before any app code loads.
  setupFiles: ['<rootDir>/tests/setup/env.ts'],
  clearMocks: true,
  // The first database test may need to start MongoDB in memory.
  testTimeout: 30000,
};
