// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

const siteKey = '6LcCEbwpAAAAAI2G93EiNd0fT5fogO5vGNMl-Q8j';

export const environmentDev = {
  production: false,
  apiEndpoint: 'http://localhost:5100/power-my-analytics/us-central1', // replace with 127.0.0.1 if not accessible
  recaptcha: {siteKey},
  firebase: {
    apiKey: 'AIzaSyAf9M-DtkkSoOk5n2vHsXgEDQPpVP_m--s',
    authDomain: 'power-my-analytics.firebaseapp.com',
    databaseURL: 'https://power-my-analytics.firebaseio.com',
    projectId: 'power-my-analytics',
    storageBucket: 'power-my-analytics.appspot.com',
    messagingSenderId: '256696640167',
    appId: '1:256696640167:web:ca4768653e874b08ef3182',
    measurementId: 'G-1EF54TQWLX',
  },
};

export const environmentProd = {
  production: true,
  apiEndpoint: 'https://us-central1-power-my-analytics.cloudfunctions.net',
  recaptcha: {siteKey},
  firebase: {
    apiKey: 'AIzaSyAf9M-DtkkSoOk5n2vHsXgEDQPpVP_m--s',
    authDomain: 'power-my-analytics.firebaseapp.com',
    databaseURL: 'https://power-my-analytics.firebaseio.com',
    projectId: 'power-my-analytics',
    storageBucket: 'power-my-analytics.appspot.com',
    messagingSenderId: '256696640167',
    appId: '1:256696640167:web:ca4768653e874b08ef3182',
    measurementId: 'G-1EF54TQWLX',
  },
};

export const environment = environmentProd;
// export const environment = environmentDev;
/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
import 'zone.js/dist/zone-error'; // Included with Angular CLI.
