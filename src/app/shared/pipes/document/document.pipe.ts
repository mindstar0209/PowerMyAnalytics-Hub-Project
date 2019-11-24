import {Pipe, PipeTransform} from '@angular/core';
import * as firebase from 'firebase/app';
import {WithId} from '../../../../../shared/interfaces/with-id';

@Pipe({
  name: 'document'
})
export class DocumentPipe<T=any, R=any> implements PipeTransform {
  static deepTransform(doc: any): any {
      if (!doc) {
        return doc;
      }

      if (doc instanceof firebase.firestore.Timestamp) {
        return doc.toDate();
      }

      if (Array.isArray(doc)) {
        return doc.map(av => DocumentPipe.deepTransform(av));
      }

      if (typeof doc === 'object') {
        const newDoc = {...doc};
        Object.keys(newDoc).forEach(k => {
          newDoc[k] = DocumentPipe.deepTransform(newDoc[k]);
        });

        return newDoc;
      }

      return doc;
  }

  transform(doc: T): R {
    return DocumentPipe.deepTransform(doc);
  }
}
