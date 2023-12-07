import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';

export class HubspotLandingPagesDimensionsReport extends DateInvariantConnectorReport<
  HubspotAccount,
  HubSpotReportDataConfig
> {
  type = 'landing_pages_dimensions';

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    const landingPagesDimensions = await client.landingPagesDimensions(config.page);

    const res = landingPagesDimensions.data.objects;

    const report = res
      .filter((l: any) => l.landing_page)
      .map((datum: any) => ({
        landing_page: {
          id: datum.analytics_page_id,
          name: datum.name,
          title: datum.html_title,
          description: datum.meta_description,
          author: datum.author,
          author_name: datum.author_name,
          image: datum.screenshot_preview_url,
          absolute_url: datum.absolute_url,
          live_domain: datum.live_domain,
          publish_date: datum.publish_date > 0 ? new Date(datum.publish_date) : null,
        },
      }));

    return new DataResponse(report, landingPagesDimensions.extras);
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
