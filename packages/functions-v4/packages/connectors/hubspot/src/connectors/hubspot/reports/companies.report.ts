import {DateRange} from '@pma/shared/interfaces/date-range';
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

    const customProperties: string[] = account.customproperties
      ? account.customproperties[this.type].map(p => p.name)
      : [];
    const customPropertiesSet: Set<string> = new Set(customProperties);

    const properties: string[] = HubSpotDefaultProperties[this.type].concat(customProperties);

    const companies = await client.companies(properties, config?.page);

    return companies
      .map((c: any) => c.properties)
      .map((datum: any) => {
        datum.date = datum.createdate;
        datum.company_hs_object_id = datum.hs_object_id; // for join
        datum.company_name = datum.name;
        delete datum.hs_object_id;
        delete datum.name;
        datum.custom = collectCustomProperties(datum, customPropertiesSet);

        // `total_revenue` includes numbers like '2939772.38559827509'
        if (datum.total_revenue) {
          datum.total_revenue = parseFloat(datum.total_revenue);
        }

        return datum;
      }).tz(account.timezone);
  }
}
