import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first, map} from 'rxjs/operators';
import {Connector} from '../../../../../shared/types/connector';
import {ConnectorModel} from '../../../../../shared/types/connector/connector.model';
import {ConnectorsPipe} from '@shared/pipes/connectors/connectors.pipe';
import {environment} from '@environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ConnectorsService extends BaseService {
  endpoint = environment.apiEndpoint + '/http-connectors';

  constructor(private http: HttpClient, private transformer: ConnectorsPipe) {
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
}
