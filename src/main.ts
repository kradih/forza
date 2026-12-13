import { isDevMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServiceWorker } from '@angular/service-worker';
import { native } from './native';
import { App } from './app';

bootstrapApplication(App, {
  providers: [
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && !native,
      registrationStrategy: 'registerImmediately',
    }),
  ],
}).catch(console.error);
