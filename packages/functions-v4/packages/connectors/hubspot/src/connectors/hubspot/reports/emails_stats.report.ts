import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../hubspot.connector';

export class HubspotEmailsStatsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'emails_stats';
  groupKeys = ['reportId'];

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);
    const today = toShortISO(new Date());

    const req = await client.getEmailStatistics(config.page);

    const res = req.data.objects.filter((r: any) => r.stats);
    const report = res.map((datum: any) =>
      Object.assign(
        Object.assign(
          {
            date: today,
            publishDate: new Date(datum.publishDate),
            campaignName: datum.campaignName,
            campaignUtm: datum.campaignUtm,
            type: datum.emailType,
            name: datum.name,
            primaryEmailCampaignId: datum.primaryEmailCampaignId,
            reportId: datum.id,
            subject: datum.subject,
            url: datum.url,
            fromName: datum.fromName,
            replyTo: datum.replyTo,
          },
          datum.stats.counters
        ),
        {
          open_device_breakdown: JSON.stringify(datum.stats.deviceBreakdown.open_device_type),
          click_device_breakdown: JSON.stringify(datum.stats.deviceBreakdown.click_device_type),
        }
      )
    );
    return new DataResponse(report, req.extras);
  }

  queries(account: HubspotAccount) {
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }
}
