import { bootstrapApplication } from '@angular/platform-browser';
import { APP_PROVIDERS, AppComponent } from './app/app';

bootstrapApplication(AppComponent, { providers: APP_PROVIDERS })
  .catch(error => console.error(error));

