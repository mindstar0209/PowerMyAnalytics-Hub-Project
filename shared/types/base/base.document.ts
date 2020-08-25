import * as admin from 'firebase-admin';

export interface BaseDocument {
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}
