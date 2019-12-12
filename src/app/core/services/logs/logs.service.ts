import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {AngularFirestore} from '@angular/fire/firestore';
import {LogPipe} from '@shared/pipes/logs/log.pipe';
import {map} from 'rxjs/operators';
import {EntityLogDocument, EntityLogModel} from '../../../../../shared/types/logs';
import {Observable} from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LogsService extends BaseService {
  constructor(private afs: AngularFirestore, private transformer: LogPipe) {
    super();
  }

  list(entityPath: string): Observable<EntityLogModel[]> {
    const entityRef = this.afs.doc(entityPath).ref;
    return this.afs.collection('logs', ref =>
      ref.where(`ref`, '==', entityRef).orderBy('createdAt', 'desc').limit(100)
    ).valueChanges().pipe(
      map((logs: EntityLogDocument[]) => logs.map(this.transformer.transform))
    )
  }
}
