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

    internal: boolean; // Request is coming from internal routing
    ignoreUsage: boolean; // Request should not update account usage

    // SAML related
    idp: {
      options: any;
    };
    authnRequest: any;
    session: any;
    metadata: any;
    participant: any;
  }

  export interface Response {
    authToken: any;
  }
}
