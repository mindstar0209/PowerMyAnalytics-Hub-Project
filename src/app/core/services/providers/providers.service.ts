import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseService } from '@core/services/base.service';
import { environment } from '@environments/environment';
import { first } from 'rxjs/operators';
import { Provider } from '../../../../../shared/interfaces/provider.interface';

@Injectable({
  providedIn: 'root'
})
export class ProvidersService extends BaseService {

  endpoint = environment.apiEndpoint + '/http-providers';

  constructor(private http: HttpClient) {
    super();
  }

  /**
   * TODO docs
   */
  list(): Promise<Provider[]> {
    return this.http.get(this.endpoint).pipe(first()).toPromise() as Promise<Provider[]>;
  }
}
