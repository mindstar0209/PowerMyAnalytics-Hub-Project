import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first, map} from 'rxjs/operators';
import {Connector} from '../../../../../shared/types/connector';
import {ConnectorModel} from '../../../../../shared/types/connector/connector.model';
import {ConnectorPipe} from '@shared/pipes/connector/connector.pipe';
import {environment} from '@environments/environment';
import {AngularFireDatabase} from '@angular/fire/database';

@Injectable({
  providedIn: 'root'
})
export class ConnectorsService extends BaseService {
  endpoint = environment.apiEndpoint + '/http-connectors';

  constructor(private http: HttpClient, private transformer: ConnectorPipe, private db: AngularFireDatabase) {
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

  getTemplateStatuses() {
    return this.db.object('templateStatus').valueChanges()
  }
}
