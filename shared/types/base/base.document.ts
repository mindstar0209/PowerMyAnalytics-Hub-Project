import * as firebase from 'firebase/app';

export interface BaseDocument {
  createdAt: firebase.firestore.Timestamp;
  updatedAt: firebase.firestore.Timestamp;
}
