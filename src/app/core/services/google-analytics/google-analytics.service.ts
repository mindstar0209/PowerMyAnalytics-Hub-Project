import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {environment} from '@environments/environment.prod';
import {first, map} from 'rxjs/operators';
import {Connector} from '../../../../../shared/types/connector';
import {ConnectorProvider} from '../../../../../shared/types/connector-provider';
import {ConnectorModel} from '../../../../../shared/types/connector/connector-provider.model';
import {ConnectorsProviderPipe} from '@shared/pipes/connectors-provider/connectors-provider.pipe';
import {ConnectorsPipe} from '@shared/pipes/connectors/connectors.pipe';

@Injectable({
  providedIn: 'root'
})
export class GoogleAnalyticsService extends BaseService {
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
