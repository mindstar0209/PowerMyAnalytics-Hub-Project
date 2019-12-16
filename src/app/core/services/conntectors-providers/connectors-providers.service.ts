import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {environment} from '@environments/environment';
import {ConnectorsProviderPipe} from '@shared/pipes/connectors-provider/connectors-provider.pipe';
import {first, map} from 'rxjs/operators';
import {ConnectorProvider, ConnectorProviderModel} from '../../../../../shared/types/connector-provider';
import {ConfigItem} from '../../../../../shared/types/connector';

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
  list(): Promise<ConnectorProviderModel[]> {
    return this.http.get(environment.apiEndpoint + '/http-providers').pipe(
      first(),
      map((providers: ConnectorProvider[]) => providers.map(this.transformer.transform))
    ).toPromise();
  }

  /**
   * TODO docs
   */
  async getRedirectUri(type: string, organizationId: string): Promise<string> {
    const requestUrl = environment.apiEndpoint + `/connectors-${type}-redirect/?organizationId=${organizationId}`;
    const {uri} = await (this.http.get(requestUrl, {withCredentials: true}).pipe(first()).toPromise() as Promise<{ uri: string }>);
    return uri;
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
