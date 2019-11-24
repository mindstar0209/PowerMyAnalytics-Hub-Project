declare namespace Express {
  import QueryDocumentSnapshot = firebase.firestore.QueryDocumentSnapshot;

  export interface Request {
    user: QueryDocumentSnapshot;
    authToken: any
    authId: any;
  }
  export interface Response {
    authToken: any
  }
}
