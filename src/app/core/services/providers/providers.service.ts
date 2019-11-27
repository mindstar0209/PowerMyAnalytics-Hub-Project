import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {environment} from '@environments/environment';
import {first} from 'rxjs/operators';
import {Provider} from '../../../../../shared/types/provider';

@Injectable({
  providedIn: 'root'
})
export class ProvidersService extends BaseService {


  constructor(private http: HttpClient) {
    super();
  }

  /**
   * TODO docs
   */
  list(): Promise<Provider[]> {
    return this.http.get(environment.apiEndpoint + '/http-providers').pipe(first()).toPromise() as Promise<Provider[]>;
  }

  /**
   * TODO docs
   */
  async getRedirectUri(type: string, organizationId: string): Promise<string> {
    const requestUrl = environment.apiEndpoint + `/connectors-${type}-redirect/?organizationId=${organizationId}`;
    const {uri} = await (this.http.get(requestUrl, {withCredentials: true}).pipe(first()).toPromise() as Promise<{ uri: string }>);
    return uri;
  }
}
