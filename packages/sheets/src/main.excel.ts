import { enableProdMode } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { environment } from './environments/environment';

import * as OfficeHelpers from '@microsoft/office-js-helpers';

if (environment.production) {
    enableProdMode();
}

// Initialize Office first

Office.initialize = reason => {
    console.log('Office initializing ...');
    
    // Inform the Authenticator to automatically close the authentication dialog once the authentication is complete.

    if (OfficeHelpers.Authenticator.isAuthDialog()) { return; }
    
    // Bootstrap AppModule

    platformBrowserDynamic().bootstrapModule(AppModule)
        .catch(err => console.error(err));
};
