import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseService } from '@core/services/base.service';
import { environment } from '@environments/environment.prod';
import { Observable } from 'rxjs';
import { first } from 'rxjs/operators';
import { Connector } from '../../../../../shared/interfaces/connector.interface';

@Injectable({
  providedIn: 'root'
})
export class ConnectorsService extends BaseService {
  endpoint = environment.apiEndpoint + '/http-connectors';

  constructor(private http: HttpClient) {
    super();
  }

  /**
   * TODO docs
   */
  list(): Promise<Connector[]> {
    return this.http.get(this.endpoint).pipe(first()).toPromise() as Promise<Connector[]>;
  }
}
