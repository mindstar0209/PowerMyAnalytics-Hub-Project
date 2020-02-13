// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  apiEndpoint: 'http://127.0.0.1:5000/power-my-analytics/us-central1',
  firebase: {
    apiKey: 'AIzaSyDkHaaYVA1M87-6sTDS5bAgsE4wXTVzNWs',
    authDomain: 'pma-auth-dev.firebaseapp.com',
    databaseURL: 'https://pma-auth-dev.firebaseio.com',
    projectId: 'pma-auth-dev',
    storageBucket: 'pma-auth-dev.appspot.com',
    messagingSenderId: '584386727065',
    appId: '1:584386727065:web:7c1f7265357b6d2f7fbc08',
    measurementId: 'G-JEWPCJ5NTD'
  }
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/dist/zone-error';  // Included with Angular CLI.
