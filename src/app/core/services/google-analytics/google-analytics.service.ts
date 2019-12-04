import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {first} from 'rxjs/operators';
import {GAAccount, GADataSource, GAProfile} from '../../../../../shared/interfaces/google-analytics.interface';
import {environment} from '@environments/environment';

@Injectable({
  providedIn: 'root'
})
export class GoogleAnalyticsService extends BaseService {
  endpoint = environment.apiEndpoint + '/importer-accounts/';

  constructor(private http: HttpClient) {
    super();
  }

  /**
   * Get GA Accounts for a specific account in an organization
   */
  getAccounts(organizationId: string, accountId: string): Promise<GAAccount[]> {
    const url = this.endpoint + `?organizationId=${organizationId}&accountId=${accountId}`;
    return this.http.get(url).pipe(first()).toPromise() as Promise<GAAccount[]>;
  }

  /**
   * Get GA Data Sources for a specific GA Account for an account in an organization
   */
  getDataSources(organizationId: string, accountId: string, gaAccountId: string, gaWebPropertyId: string): Promise<GADataSource[]> {
    const url = this.endpoint + `data-sources?organizationId=${organizationId}&accountId=${accountId}&gaAccountId=${gaAccountId}&gaWebPropertyId=${gaWebPropertyId}`;
    return this.http.get(url).pipe(first()).toPromise() as Promise<GADataSource[]>;
  }

  /**
   * Get GA Profiles for a specific GA Account for an account in an organization
   */
  getProfiles(organizationId: string, accountId: string, gaAccountId: string, gaWebPropertyId: string): Promise<GAProfile[]> {
    const url = this.endpoint + `profiles?organizationId=${organizationId}&accountId=${accountId}&gaAccountId=${gaAccountId}&gaWebPropertyId=${gaWebPropertyId}`;
    return this.http.get(url).pipe(first()).toPromise() as Promise<GAProfile[]>;
  }
}
