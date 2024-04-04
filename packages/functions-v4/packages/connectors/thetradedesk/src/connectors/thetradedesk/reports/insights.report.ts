import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
export interface TheTradeDeskReportConfig extends ReportDataConfig {
  advertiser_id: string;
}

export class TheTradeDeskInsightsReport extends DateInvariantConnectorReport<TheTradeDeskAccount> {
  type = 'insights';

  asyncPollingWait = 10000;

  joins = {
    campaigns: {canUseQuery: true, isUnique: true, keys: ['CampaignId', 'advertiser_id']},
  };

  async asyncReportStatus(
    account: TheTradeDeskAccount,
    dateRange: DateRange,
    config: TheTradeDeskReportConfig,
    reportInfo: string
  ): Promise<any> {
    const client = TheTradeDeskAuth.getClient(account);
    let reportStatus;
    try {
      reportStatus = await client.getReportStatus(reportInfo);
    } catch (e) {
      if (e instanceof TryAgainSoonError) {
        return false;
      }
      if (e.message.includes('Unauthorized')) {
        // weird error from amazon during report status check, ignore and check status again
        return false;
      }
      throw e;
    }
    const status = reportStatus.ReportExecutionState;
    console.log('reportStatus', status);

    if (status === 'Complete') {
      return reportStatus;
    }
    if (status === 'Pending' || status === 'InProgress') {
      return false;
    }

    throw new httpErrors.InternalServerError(`Explore report status - ${reportStatus.report_status}`);
  }

  async asyncReportData(
    account: TheTradeDeskAccount,
    dateRange: DateRange,
    config: TheTradeDeskReportConfig,
    reportInfo: string,
    reportStatus: any
  ) {
    const client = TheTradeDeskAuth.getClient(account);

    const report = await client.downloadReport(reportStatus);
    return report.map((datum: any) => {
      const fixed = fixKeysName(datum);
      return fixed;
    });
  }

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.advertiser_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Advertiser not found');
    }
    const client = TheTradeDeskAuth.getClient(account);

    return client.insightsReport(account.schedulerId);
  }

  queries(account: TheTradeDeskAccount): Dictionary[] {
    const advertisers = account.advertisers ?? [];

    return advertisers.map(a => ({advertiser_id: a.id}));
  }
}
