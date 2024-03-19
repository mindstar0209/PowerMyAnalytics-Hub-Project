import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';
import {toShortISO} from '@pma/shared/utils/date/date';

export interface TheTradeDeskReportConfig extends ReportDataConfig {
  advertiser_id: string;
}

export class TheTradeDeskInsightsReport extends ConnectorReport<TheTradeDeskAccount> {
  type = 'insights';

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.advertiser_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Advertiser not found');
    }

    const client = TheTradeDeskAuth.getClient(account);
    const res = await client.insightsReport(adAccount.campaignIds);

    const report = res.map((campaign: any) => {
      campaign.date = campaign.GoalInfo?.LastCalculatedAt ?? toShortISO(new Date());
      campaign.campaign_id = campaign.CampaignId;
      campaign.Impressions = campaign.GoalInfo?.Impressions ?? 0;
      campaign.CPM = campaign.GoalInfo?.CPMInAdvertiserCurrency?.Amount ?? 0;
      campaign.CPC = campaign.GoalInfo?.CPCInAdvertiserCurrency?.Amount ?? 0;
      campaign.CPA = campaign.GoalInfo?.CPAInAdvertiserCurrency?.Amount ?? 0;
      campaign.CPCV = campaign.GoalInfo?.CPCVInAdvertiserCurrency?.Amount ?? 0;
      campaign.VCR = campaign.GoalInfo?.VCRInPercent?.Amount ?? 0; // TODO add comment in the db - percent
      campaign.Spend = campaign.Pacing?.CurrentSpendInAdvertiserCurrency ?? 0;
      campaign.Clicks = campaign.CPC > 0 ? campaign.Spend / campaign.CPC : 0;

      delete campaign.CampaignFlightId;
      // TODO delete only when we know how to fetch all of the metrics the displayed in the UI
      // if (campaign.GoalInfo) delete campaign.GoalInfo;
      // if (campaign.Pacing) delete campaign.Pacing;

      return campaign;
    });

    return new DataResponse(report);
  }

  queries(account: TheTradeDeskAccount): Dictionary[] {
    const advertisers = account.advertisers ?? [];

    return advertisers.map(a => ({advertiser_id: a.id}));
  }

  reportQueries(account: TheTradeDeskAccount): Dictionary[] {
    return this.queries(account);
  }
}
