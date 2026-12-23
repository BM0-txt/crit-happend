import {defineConfig} from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  testIgnore: '**/unit.spec.ts',
  workers: 2,
  use: {channel: 'chrome'}
})
