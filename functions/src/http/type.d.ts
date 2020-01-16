// tslint:disable-next-line:no-namespace
declare namespace Express {

  export interface Request {
    userSnapshot: FirebaseFirestore.QueryDocumentSnapshot;
    organizationSnapshot: FirebaseFirestore.DocumentSnapshot;
    accountSnapshot: FirebaseFirestore.DocumentSnapshot;
    authToken: string;
    authId: import('../../firebase').admin.auth.DecodedIdToken;
    uid: string;
  }

  export interface Response {
    authToken: any
  }
}
