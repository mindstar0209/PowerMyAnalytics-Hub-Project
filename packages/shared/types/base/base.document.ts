import {Timestamp} from 'firebase/firestore';

export interface BaseDocument {
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
