import {DateRange} from '@pma/shared/interfaces/date-range';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../constants';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class HubspotGeoReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'geo';
  groupKeys = ['country'];

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    const geo = await client.geo();

    const today = toShortISO(new Date());

    const report = geo
      .filter((datum: any) => datum.breakdown.length === 2) // enforce 2-letters form, weird geolocation #2869
      .map((datum: any) => ({
        date: today,
        country: datum.breakdown,
        geo_visits: datum.visits,
        geo_visitors: datum.visitors,
        geo_newVisitorSessionRate: datum.newVisitorSessionRate,
      }));

    return new DataResponse(report);
  }

  queries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }

  reportQueries(account: HubspotAccount) {
    if (account.customObjects && this.type in account.customObjects)
      return [{account_id: account.id, filter: 'created'}];
    return this.queries(account);
  }
}
