import firebase from 'firebase';

export interface BaseDocument {
  createdAt: firebase.firestore.Timestamp;
  updatedAt: firebase.firestore.Timestamp;
}
