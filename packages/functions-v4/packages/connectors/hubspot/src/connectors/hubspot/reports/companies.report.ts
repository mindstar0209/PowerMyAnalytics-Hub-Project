import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotDefaultProperties, HubSpotReportDataConfig} from '../constants';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {collectCustomProperties} from './utils';

export class HubspotCompaniesReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'companies';
  dateColumns = ['createdate'];
  groupKeys = ['company_hs_object_id'];
  interpolate = false;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjects(account, dateRange, config);

    const customProperties: string[] = account.customproperties
      ? account.customproperties[config.type].map(p => p.name)
      : [];

    const properties: string[] = HubSpotDefaultProperties[this.type].concat(customProperties);

    const req = await client.companies(properties, config.page);

    const companies = req.data.results;
    const customPropertiesSet: Set<string> = new Set(customProperties);

    const report = companies
      .map((c: any) => c.properties)
      .map((datum: any) => {
        datum.date = datum.createdate;
        datum.company_hs_object_id = datum.hs_object_id; // for join
        datum.company_name = datum.name;
        delete datum.hs_object_id;
        delete datum.name;
        datum.custom = collectCustomProperties(datum, customPropertiesSet);
        return datum;
      });

    return new DataResponse(report, req.extras, account.timezone);
  }

  reportQueries(account: HubspotAccount) {
    if (account.customObjects && this.type in account.customObjects)
      return [{account_id: account.id, filter: 'created'}];
    return [];
  }
}
