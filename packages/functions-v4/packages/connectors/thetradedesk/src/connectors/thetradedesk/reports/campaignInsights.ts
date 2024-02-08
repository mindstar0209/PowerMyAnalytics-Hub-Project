import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface TheTradeDeskInsightsReportConfig extends ReportDataConfig {
  CampaignId: string;
}

export abstract class TheTradeDeskInsightsReport extends ConnectorReport<TheTradeDeskAccount> {
  isCache = false;

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskInsightsReportConfig) {
    const client = TheTradeDeskAuth.getClient(account);
    const report = await client.insightsReport(config.CampaignId);

    return new DataResponse(report);
  }

  queries(account: TheTradeDeskAccount): Dictionary[] {
    return [];
  }
}
