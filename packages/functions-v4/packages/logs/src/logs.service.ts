import {FirebaseFirestore, DocumentReference} from '@firebase/firestore-types';

export class LogsService {
  private static firestore: FirebaseFirestore;

  static initFirebase(firestore: FirebaseFirestore) {
    LogsService.firestore = firestore;
  }

  static log(ref: DocumentReference<any> | null, type: string, params: any = {}): Promise<DocumentReference<any>> {
    return LogsService.firestore.collection('logs').add({
      ref,
      type,
      params,
      createdAt: new Date(),
    });
  }
}
