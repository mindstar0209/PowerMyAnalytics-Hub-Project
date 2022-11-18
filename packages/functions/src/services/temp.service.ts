import {admin} from '../firebase';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
const md5 = require('js-md5');

export class TempService {
  static collection = admin.firestore().collection('temp');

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
