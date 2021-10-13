import {Injectable} from '@angular/core';
import {AngularFirestore} from '@angular/fire/firestore';
import {CollectionReference} from '@angular/fire/firestore/interfaces';
import {TemplatePipe} from '@shared/pipes/template/template.pipe';
import {Observable} from 'rxjs';
import {map, tap} from 'rxjs/operators';
import {WithId} from '@pma/shared/interfaces/with-id';
import {TemplateDocument, TemplateModel} from '@pma/shared/types/template';
import {orderBy} from 'lodash';

@Injectable({
  providedIn: 'root'
})
export class TemplatesService {
  static readonly MAX_LIMIT: number = 100;

  constructor(private afs: AngularFirestore, private templatePipe: TemplatePipe) {
  }

  get templates$(): Observable<TemplateModel[]> {
    return this.afs.collection<TemplateDocument>('templates', (ref: CollectionReference) => ref
      .where('status', '==', 'active')
      .limit(TemplatesService.MAX_LIMIT))
      .valueChanges({idField: 'id'})
      .pipe(
        map(collection => this.transformCollection(collection)),
        // map(models => orderBy(models, ['updatedAt'], ['desc']))
      );
  }

  private transformCollection(collection: WithId<TemplateDocument>[]) {
    return collection.map(doc => this.templatePipe.transform(doc, doc.id));
  }
}
