import {FirebaseFirestore} from '@firebase/firestore-types';

// eslint-disable-next-line @typescript-eslint/no-namespace
declare namespace Express {
  export interface Request {
    userSnapshot: FirebaseFirestore.DocumentSnapshot;
    organizationSnapshot: FirebaseFirestore.DocumentSnapshot;
    applicationSnapshot: boolean;
    accountSnapshot: FirebaseFirestore.DocumentSnapshot;
    tokenSnapshot: FirebaseFirestore.DocumentSnapshot;
    authToken: string;
    authId: import('firebase-admin').auth.DecodedIdToken;
    uid: string;
  }

  export interface Response {
    authToken: any
  }
}
