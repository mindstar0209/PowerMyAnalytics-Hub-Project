import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {BaseService} from '@core/services/base.service';
import {environment} from '../../../../environments/environment';
import {ConnectorsProviderPipe} from '@shared/pipes/connectors-provider/connectors-provider.pipe';
import {first, map} from 'rxjs/operators';
import {ConnectorProvider, ConnectorProviderModel} from '@pma/shared/types/connector-provider';
import {ConfigItem} from '@pma/shared/types/connector';
import {Observable} from 'rxjs';
import {OrganizationsService} from '@core/services/organizations/organizations.service';
import firebase from 'firebase/app';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/utils/date/date';

@Injectable({
  providedIn: 'root'
})
export class ConnectorsProvidersService extends BaseService {

  constructor(private http: HttpClient,
              private transformer: ConnectorsProviderPipe,
              private organizations: OrganizationsService) {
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
  getRedirectUri(type: string, organizationId: string, extra?: Dictionary): Observable<{ uri: string }> {
    let requestUrl = environment.apiEndpoint + `/connectors-${type}-redirect/?organizationId=${organizationId}`;
    if (extra) {
      requestUrl += '&' + new URLSearchParams(extra);
    }
    return this.http.get(requestUrl, {withCredentials: true}) as Observable<{ uri: string }>;
  }

  /**
   * TODO docs
   */
  connectAccount(type: string, organizationId: string, formValue: any) {
    const params = {...formValue, organizationId};
    const requestUrl = environment.apiEndpoint + `/connectors-${type}-token/?` + new URLSearchParams(params);
    return this.http.get(requestUrl, {withCredentials: true}).pipe(first());
  }

  /**
   * TODO docs
   */
  getFields(type: string): Promise<ConfigItem[]> {
    const requestUrl = environment.apiEndpoint + `/connectors-${type}-fields`;
    return this.http.get(requestUrl).pipe(first()).toPromise() as Promise<ConfigItem[]>;
  }

  async removeUsage(organizationId: string, accountId: string, connector: string, usageKey: string): Promise<void> {
    const pathUsageKey = ['connections', accountId, 'usage', connector, usageKey].join('.');
    const pathUsageName = ['connections', accountId, 'usageNames', connector, usageKey].join('.');

    await this.organizations.update(organizationId, {[pathUsageKey]: firebase.firestore.FieldValue.delete()});
    return this.organizations.update(organizationId, {[pathUsageName]: firebase.firestore.FieldValue.delete()});
  }

  async addUsage(organizationId: string, accountId: string, connector: string, configType: string, usageKeys: string[], usageNames: string[]): Promise<any> {
    // Add connector usage directly to Firestore organizations document
    // NOTE:  This is not currently used. It is an alternative to using the organization HTTP endpoint 'update-usage' but would require changes to Firestore rules
    const today = toShortISO(new Date());
    const updateObj: Dictionary<string> = {};

    usageKeys.forEach((k, i) => {
      updateObj[`connections.${accountId}.usage.${connector}.${k}`] = today;
      const name = usageNames[i];
      if (name) {
        updateObj[`connections.${accountId}.usageNames.${connector}.${k}`] = name;
      }
    });

    console.log('Connector usage update:', organizationId, updateObj);
    return this.organizations.update(organizationId, updateObj);
  }
}
