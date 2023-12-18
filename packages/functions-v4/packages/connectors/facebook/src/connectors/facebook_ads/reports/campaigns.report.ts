import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {campaignsCurrencyFields, campaignsFields, effectiveStatus, FacebookAdsReportDataConfig} from '../constants';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';

export class FacebookAdsCampaignsReport extends DateInvariantConnectorReport<
  FacebookAdsAccount,
  FacebookAdsReportDataConfig
> {
  type = 'campaigns';

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAdsAuth.getClient(account);

    const fields = subsetFields(campaignsFields.concat(campaignsCurrencyFields), config.fields);
    const limit = (config.page ? config.page.limit : null) || 100;
    const after = config.page ? config.page.after || undefined : undefined;

    const campaigns = await client.campaigns(
      config.account,
      fields,
      {
        effective_status: effectiveStatus,
        limit,
      },
      after
    );
    const report = campaigns.data.map((c: any) => {
      c.campaign_id = c.id;
      c.campaign_name = c.name;
      c.campaign_status = c.status;
      delete c.id;
      delete c.name;
      delete c.status;
      campaignsCurrencyFields.forEach(f => (c[f] = c[f] ? Number(c[f]) / 100 : null));
      return c;
    });

    return new DataResponse(report, campaigns.extras);
  }

  queries(account: FacebookAdsAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
