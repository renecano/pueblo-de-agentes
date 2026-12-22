import { defineConfig, devices } from '@playwright/test';

const local = process.env.CHROMIUM;
export default defineConfig({
  testDir: 'e2e',
  retries: 0,
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  // Los tres motores deben contar la misma historia. En local basta con Chromium: CHROMIUM=/ruta npm run test:e2e
  projects: local
    ? [{ name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { executablePath: local } } }]
    : [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
      ],
});
