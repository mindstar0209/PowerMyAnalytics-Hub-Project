import {admin} from '../../firebase';

export class LogsService {
  static log(
    ref: FirebaseFirestore.DocumentReference | null,
    type: string,
    params: any = {}
  ): Promise<FirebaseFirestore.DocumentReference> {
    return admin.firestore().collection('logs').add({
      ref,
      type,
      params,
      createdAt: new Date(),
    });
  }
}
