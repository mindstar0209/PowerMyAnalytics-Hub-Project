import { onCreateAuth } from './background/auth/auth.on-create';
import { onWriteOrganization } from './background/organization/organization.on-write';
import { organizationsHttp } from './http/organizations';

// // Start writing Firebase Functions
// // https://firebase.google.com/docs/functions/typescript
//
// export const helloWorld = functions.https.onRequest((request, response) => {
//  response.send("Hello from Firebase!");
// });

module.exports = {
  auth: {
    onCreate: onCreateAuth
  },
  organization: {
    onWrite: onWriteOrganization
  },
  http: {
    organizations: organizationsHttp
  },
};
