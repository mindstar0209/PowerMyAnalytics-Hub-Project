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
  isCache = false;

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.advertiser_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Advertiser not found');
    }

    const client = TheTradeDeskAuth.getClient(account);
    const res = await client.insightsReport(adAccount.campaignIds);

    const report = res.map((campaign: any) => {
      campaign.date = campaign.GoalInfo?.LastCalculatedAt ?? toShortISO(new Date());
      delete campaign.CampaignFlightId;

      console.log(campaign);
      return campaign;
    });

    return new DataResponse(report);
  }

  queries(account: TheTradeDeskAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: TheTradeDeskAccount): Dictionary[] {
    const advertisers = account.advertisers ?? [];

    return advertisers.map(a => ({advertiser_id: a.id}));
  }
}
