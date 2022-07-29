import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {CollectionReference, FirebaseFirestore} from '@firebase/firestore-types';

const md5 = require('js-md5');

export class TempService {
  private static collection: CollectionReference;

  static initFirebase(firestore: FirebaseFirestore) {
    TempService.collection = firestore.collection('temp');
  }

  static get(id: string) {
    return TempService.collection.doc(md5(id)).get();
  }

  static set(id: string, val: Dictionary) {
    return TempService.collection.doc(md5(id)).set({
      ...val,
      createdAt: new Date(),
    });
  }
}
