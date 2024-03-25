import {Injectable} from '@angular/core';
import {AngularFirestore} from '@angular/fire/compat/firestore';
import {CollectionReference, DocumentReference} from '@angular/fire/compat/firestore/interfaces';
import {TemplatePipe} from '@shared/pipes/template/template.pipe';
import {Observable} from 'rxjs';
import {map} from 'rxjs/operators';
import {WithId} from '@pma/shared/interfaces/with-id';
import {Template, TemplateDocument, TemplateModel} from '@pma/shared/types/template';

@Injectable({
  providedIn: 'root',
})
export class TemplatesService {
  dbPathTemplates = 'templates';
  static readonly MAX_LIMIT: number = 100;

  constructor(private afs: AngularFirestore, private templatePipe: TemplatePipe) {}

  get templates$(): Observable<TemplateModel[]> {
    return this.afs
      .collection<TemplateDocument>('templates', (ref: CollectionReference) =>
        ref.where('status', '==', 'active').limit(TemplatesService.MAX_LIMIT)
      )
      .valueChanges({idField: 'id'})
      .pipe(
        map(collection => this.transformCollection(collection))
        // map(models => orderBy(models, ['updatedAt'], ['desc']))
      );
  }

  private transformCollection(collection: WithId<TemplateDocument>[]) {
    return collection.map(doc => this.templatePipe.transform(doc, doc.id));
  }

  createTemplateDefinition(template: Template): Promise<DocumentReference> {
    return this.afs.collection(this.dbPathTemplates).add(template);
    // TODO drew code in comment is new code before review
    // const number = template.number || 1;
    // return this.afs.collection(this.dbPathTemplates).add({...template, number});
  }

  updateTemplateDefinition(id: string, template: Template): Promise<void> {
    // TODO drew code in comment is new code before review
    // const templateOrder = template.number || 1;
    return this.afs
      .collection(this.dbPathTemplates)
      .doc(id)
      .update({
        ...template,
        // templateOrder,
      });
  }

  removeTemplateDefinition(id: string): Promise<void> {
    return this.afs.collection(this.dbPathTemplates).doc(id).delete();
  }
}
