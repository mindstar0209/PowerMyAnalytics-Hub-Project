import {Pipe, PipeTransform} from '@angular/core';
import * as firebase from 'firebase';

export class DocumentTransformer {
  static transform(doc: any): any {
    if (!doc) {
      return doc;
    }

    if (doc instanceof firebase.firestore.Timestamp) {
      return doc.toDate();
    }

    if (Array.isArray(doc)) {
      return doc.map(av => DocumentTransformer.transform(av));
    }

    if (typeof doc === 'object') {
      const newDoc = {...doc};
      Object.keys(newDoc).forEach(k => {
        newDoc[k] = DocumentTransformer.transform(newDoc[k]);
      });

      return newDoc;
    }

    return doc;
  }
}

@Pipe({
  name: 'organization'
})
export class DocumentPipe implements PipeTransform {
  transform(doc: any): any {
    return DocumentTransformer.transform(doc);
  }
}
