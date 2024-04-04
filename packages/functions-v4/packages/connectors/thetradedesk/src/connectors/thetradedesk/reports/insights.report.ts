import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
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
    if (status === 'Pending') {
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
    console.log(report);
    return new DataResponse(report);
    // return report.map((campaign: any) => {
    //   campaign.date = campaign.GoalInfo?.LastCalculatedAt ?? toShortISO(new Date());
    //   campaign.Impressions = campaign.GoalInfo?.Impressions ?? 0;
    //   campaign.CPM = campaign.GoalInfo?.CPMInAdvertiserCurrency?.Amount ?? 0;
    //   campaign.CPC = campaign.GoalInfo?.CPCInAdvertiserCurrency?.Amount ?? 0;
    //   campaign.CPA = campaign.GoalInfo?.CPAInAdvertiserCurrency?.Amount ?? 0;
    //   campaign.CPCV = campaign.GoalInfo?.CPCVInAdvertiserCurrency?.Amount ?? 0;
    //   campaign.VCR = campaign.GoalInfo?.VCRInPercent?.Amount ?? 0;
    //   campaign.Spend = campaign.Pacing?.CurrentSpendInAdvertiserCurrency ?? 0;
    //
    //   delete campaign.CampaignFlightId;
    //   // TODO delete only when we know how to fetch all of the metrics the displayed in the UI
    //   // if (campaign.GoalInfo) delete campaign.GoalInfo;
    //   // if (campaign.Pacing) delete campaign.Pacing;
    //
    //   return campaign;
    // });
  }

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.advertiser_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Advertiser not found');
    }

    const client = TheTradeDeskAuth.getClient(account);
    const body = {
      ReportDateFormat: 'International',
      ReportDateRange: 'Last7Days',
      ReportFileFormat: 'ExcelPivot',
      ReportFrequency: 'Daily',
      ReportNumericFormat: 'International',
      ReportScheduleName: 'PMA - ReportScheduleName',
      ReportTemplateId: '16353',
      TimeZone: 'UTC',
      AdvertiserFilters: ['zozgs26'],
      reportScheduleId: '77777',
      reportScheduleStatus: 'Disabled',
      LookbackDays: 1,
      IsCompleted: true,
      IncludeHeaders: true,
      scheduleStartDate: '2024-03-31',
    };

    return client.insightsReport(body);
  }

  queries(account: TheTradeDeskAccount): Dictionary[] {
    const advertisers = account.advertisers ?? [];

    return advertisers.map(a => ({advertiser_id: a.id}));
  }
}
