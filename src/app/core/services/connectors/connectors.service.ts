import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first, map} from 'rxjs/operators';
import {Connector} from '../../../../../shared/types/connector';
import {ConnectorModel} from '../../../../../shared/types/connector/connector.model';
import {ConnectorPipe} from '@shared/pipes/connector/connector.pipe';
import {environment} from '@environments/environment';
import {AngularFireDatabase} from '@angular/fire/database';
import {AngularFirestore} from '@angular/fire/firestore';
import {OrganizationDocument} from '../../../../../shared/types/organization';
import {EntityLogDocument} from '../../../../../shared/types/logs';
import {LogsService} from '@core/services/logs/logs.service';
import {dayTime, toShortISO} from '../../../../../shared/utils/date/date';

@Injectable({
  providedIn: 'root'
})
export class ConnectorsService extends BaseService {
  endpoint = environment.apiEndpoint + '/http-connectors';

  constructor(private http: HttpClient, private transformer: ConnectorPipe,
              private db: AngularFireDatabase, private logs: LogsService) {
    super();
  }

  /**
   * TODO docs
   */
  list(): Promise<ConnectorModel[]> {
    return this.http.get(environment.apiEndpoint + '/http-connectors').pipe(
      first(),
      map((providers: Connector[]) => providers.map(this.transformer.transform))
    ).toPromise();
  }

  private connectorEndpoint(type: string) {
    return `connectors-${type.replace('_', '-')}`;
  }

  getConfig(type: string, organizationId: string, accountId: string) {
    const path = `/${this.connectorEndpoint(type)}-config/?organizationId=${organizationId}&accountId=${accountId}`;
    return this.http.get(environment.apiEndpoint + path).pipe(first()).toPromise();
  }

  backfill(organizationId: string, accountId: string, connector: string, usageKey: string, start: Date, end: Date) {
    const path = `/http-accounts/backfill?organizationId=${organizationId}&accountId=${accountId}&connector=${connector}&usageKey=${usageKey}&start=${toShortISO(start)}&end=${toShortISO(end)}`;
    return this.http.get(environment.apiEndpoint + path).pipe(first()).toPromise();
  }

  getTemplateStatuses() {
    return this.db.object('templateStatus').valueChanges()
  }

  getTemplateHistoricStatuses(days: number = 7) {
    const after = new Date(Date.now() - dayTime * days);
    return this.logs.list([], ['templateError'], after, 1000);
  }
}
