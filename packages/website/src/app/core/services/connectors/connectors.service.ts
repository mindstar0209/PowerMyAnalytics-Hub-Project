import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first, map} from 'rxjs/operators';
import {Connector} from '@pma/shared/types/connector';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {ConnectorPipe} from '@shared/pipes/connector/connector.pipe';
import {environment} from '../../../../environments/environment';
import {AngularFireDatabase} from '@angular/fire/compat/database';
import {LogsService} from '@core/services/logs/logs.service';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {from, Observable} from 'rxjs';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';
import {getCompetitorConnectorUrl, getCompetitorConnectorFields} from '@pma/shared/utils/connectors/connectors';

@Injectable({
  providedIn: 'root',
})
export class ConnectorsService extends BaseService {
  endpoint = environment.apiEndpoint + '/http-connectors';

  constructor(
    private http: HttpClient,
    private transformer: ConnectorPipe,
    private db: AngularFireDatabase,
    private logs: LogsService
  ) {
    super();
  }

  /**
   * TODO docs
   */
  list(): Promise<ConnectorModel[]> {
    return this.http
      .get(environment.apiEndpoint + '/http-connectors')
      .pipe(
        first(),
        map((providers: Connector[]) => providers.map(this.transformer.transform))
      )
      .toPromise();
  }

  getConfig(type: string, organizationId: string, accountId: string) {
    const path = `/${this.connectorEndpoint(type)}-config/?organizationId=${organizationId}&accountId=${accountId}`;
    return this.http
      .get(environment.apiEndpoint + path)
      .pipe(first())
      .toPromise();
  }

  getSchema(type: string) {
    const path = `/${this.connectorEndpoint(type)}-schema`;
    return this.http
      .get(environment.apiEndpoint + path)
      .pipe(first())
      .toPromise();
  }

  getSchemaInfo(type: string) {
    return this.db
      .object('schema/' + type)
      .valueChanges()
      .pipe(first())
      .toPromise();
  }

  async getSchemaCompetitor(competitor: string, type: string) {
    let schemaFields = [];

    const url = getCompetitorConnectorUrl(competitor, type);
    if (url) {
      // console.log('Competitor connector URL:', url);
      const response = (await this.http.get(url).pipe(first()).toPromise()) as any;
      schemaFields = getCompetitorConnectorFields(competitor, response);
    }

    return schemaFields;
  }

  updateSchemaField(type, lang, field, key, value) {
    return from(this.db.object(`schema/${type}/${lang}/${field}/${key}`).set(value));
  }

  removeSchemaField(type, lang, field, key) {
    return from(this.db.object(`schema/${type}/${lang}/${field}/${key}`).remove());
  }

  backfill(
    organizationId: string,
    accountId: string,
    connector: string,
    usageKey: string,
    start: Date,
    end: Date,
    reportTypes: string[]
  ) {
    const body = {
      accountId,
      connector,
      usageKey,
      reportTypes,
      start: toShortISO(start),
      end: toShortISO(end),
    };

    const path = `/http-accounts/backfill?organizationId=${organizationId}`;
    return this.http
      .post(environment.apiEndpoint + path, body)
      .pipe(first())
      .toPromise();
  }

  getBackfillHistory(organizationId: string, accountId: string, connector: string, usageKey: string) {
    const path = `/http-organizations/${organizationId}/jobs?accountId=${accountId}&connector=${connector}&key=${usageKey}`;
    return this.http
      .get<any[]>(environment.apiEndpoint + path)
      .pipe(first())
      .toPromise();
  }

  getTemplateStatuses(): Observable<Dictionary<number> | null> {
    return this.db.object<Dictionary<number> | null>('templateStatus').valueChanges();
  }

  getTemplateHistoricStatuses(days: number = 7) {
    const after = new Date(Date.now() - dayTime * days);
    return this.logs.list([], ['templateError'], after, 1000);
  }

  private connectorEndpoint(type: string) {
    return `connectors-${type.replace('_', '-')}`;
  }

  getConnectorReportTypes(connector: string) {
    const path = `/http-connectors/report-types?connector=${connector}`;
    return this.http
      .get<any[]>(environment.apiEndpoint + path)
      .pipe(first())
      .toPromise();
  }
}
