import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {Observable} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {Provider} from '../../../../../shared/interfaces/provider.interface';

@Injectable({
  providedIn: 'root'
})
export class ProvidersService extends BaseService {
  constructor(private http: HttpClient) {
    super();
  }

  list(): Observable<Provider[]> {
    return <Observable<Provider[]>>this.http.get('https://us-central1-pma-auth-dev.cloudfunctions.net/http-providers/'); // TODO config
  }
}
