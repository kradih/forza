import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const systemChromium = '/usr/bin/chromium';
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4183', screenshot: 'only-on-failure' },
  webServer: {
    command: 'python3 -m http.server 4183 --bind 127.0.0.1 --directory dist/forza/browser',
    url: 'http://127.0.0.1:4183',
    stderr: 'ignore',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        browserName: 'chromium',
        launchOptions: {
          executablePath: existsSync(systemChromium) ? systemChromium : undefined,
        },
      },
    },
    {
      name: 'mobile',
      use: {
        browserName: 'webkit',
        isMobile: true,
        hasTouch: true,
        viewport: { width: 390, height: 844 },
        launchOptions: { executablePath: process.env.WEBKIT_PATH },
      },
    },
  ],
});
