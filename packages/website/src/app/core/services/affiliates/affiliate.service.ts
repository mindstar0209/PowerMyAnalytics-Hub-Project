import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first} from 'rxjs/operators';
import {HttpClient, HttpParams} from '@angular/common/http';
import {environment} from '../../../../environments/environment';
import {AffiliateTransaction} from '../../../organizations/organization/admin/admin-manage-affiliates/admin-manage-affiliates.component';

@Injectable({
  providedIn: 'root',
})
export class AffiliateService extends BaseService {
  readonly endpoint = environment.apiEndpoint + '/http-affiliates';
  constructor(private http: HttpClient) {
    super();
  }
  getClickId(affiliateId) {
    const params = new HttpParams().set('affiliateId', affiliateId);
    return this.http
      .get<Response>(this.endpoint + '/get-sscid', {params})
      .pipe(first())
      .toPromise();
  }
  newTransaction(params: AffiliateTransaction) {
    return this.http
      .post(this.endpoint + '/new', params)
      .pipe(first())
      .toPromise() as Promise<Response>;
  }
}
