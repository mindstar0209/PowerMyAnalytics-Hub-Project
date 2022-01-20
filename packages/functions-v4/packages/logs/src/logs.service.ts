import {Firestore} from '@google-cloud/firestore';

export class LogsService {

  private static firestore: Firestore;

  static init(firestore: Firestore) {
    LogsService.firestore = firestore;
  }

  static log(ref: FirebaseFirestore.DocumentReference | null, type: string, params: any = {}): Promise<FirebaseFirestore.DocumentReference> {
    return LogsService.firestore.collection('logs').add({
      ref,
      type,
      params,
      createdAt: new Date(),
    });
  }
}
