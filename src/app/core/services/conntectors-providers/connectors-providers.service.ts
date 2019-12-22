import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {environment} from '@environments/environment';
import {ConnectorsProviderPipe} from '@shared/pipes/connectors-provider/connectors-provider.pipe';
import {first, map} from 'rxjs/operators';
import {ConnectorProvider, ConnectorProviderModel} from '../../../../../shared/types/connector-provider';
import {ConfigItem} from '../../../../../shared/types/connector';
import {Observable} from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ConnectorsProvidersService extends BaseService {


  constructor(private http: HttpClient, private transformer: ConnectorsProviderPipe) {
    super();
  }

  /**
   * TODO docs
   */
  list(): Observable<ConnectorProviderModel[]> {
    return this.http.get(environment.apiEndpoint + '/http-providers').pipe(
      map((providers: ConnectorProvider[]) => providers.map(this.transformer.transform))
    );
  }

  /**
   * TODO docs
   */
  getRedirectUri(type: string, organizationId: string): Observable<{ uri: string }> {
    const requestUrl = environment.apiEndpoint + `/connectors-${type}-redirect/?organizationId=${organizationId}`;
    return this.http.get(requestUrl, {withCredentials: true}) as Observable<{ uri: string }>;
  }

  /**
   * TODO docs
   */
  async connectAccount(type: string, organizationId: string, formValue: any): Promise<void> {
    const params = {...formValue, organizationId};
    const requestUrl = environment.apiEndpoint + `/connectors-${type}-token/?` + new URLSearchParams(params);
    await this.http.get(requestUrl, {withCredentials: true}).pipe(first()).toPromise();
  }

  /**
   * TODO docs
   */
  getFields(type: string): Promise<ConfigItem[]> {
    const requestUrl = environment.apiEndpoint + `/connectors-${type}-fields`;
    return this.http.get(requestUrl).pipe(first()).toPromise() as Promise<ConfigItem[]>;
  }
}
