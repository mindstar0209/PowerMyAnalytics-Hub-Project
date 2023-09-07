import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../hubspot.connector';
import {toShortISO} from '@pma/shared/utils/date/date';

export class HubspotGeoReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'geo';
  groupKeys = ['country'];

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
    const req = await client.getGeo();
    const res = req.data.breakdowns;
    const today = toShortISO(new Date());
    const report = res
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
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }
}
