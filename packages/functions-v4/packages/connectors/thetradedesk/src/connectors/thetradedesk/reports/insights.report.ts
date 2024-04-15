import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import * as httpErrors from 'http-errors';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TheTradeDeskReportConfig} from './_baseReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {fixDate} from '../constants';

export class TheTradeDeskInsightsReport extends ConnectorReport<TheTradeDeskAccount> {
  type = 'insights';

  asyncPollingWait = 10000;
  isBackfill = false;
  isLive = false;

  joins = {
    creatives: {canUseQuery: true, isUnique: true, keys: ['CreativeId', 'advertiser_id']},
    adgroups: {canUseQuery: true, isUnique: true, keys: ['AdGroupId', 'advertiser_id']},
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
      if (account.advertisers && account.advertisers[0].id) {
        reportStatus = await client.getReportStatus(reportInfo, account.advertisers[0].id);
      }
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
  ): Promise<DataResponse> {
    const client = TheTradeDeskAuth.getClient(account);

    const req = await client.downloadReport(reportStatus);
    const report = req.data.slice(0, -1).map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = fixDate(fixed.Date);
      fixed.advertiser_id = fixed.Advertiser_ID;
      fixed.CampaignId = fixed.Campaign_ID;
      fixed.CampaignName = fixed.Campaign;
      fixed.AdGroupId = fixed.Ad_Group_ID;
      fixed.AdGroupName = fixed.Ad_Group;
      fixed.CreativeName = fixed.Creative;
      fixed.CreativeId = fixed.Creative_ID;

      delete fixed.Date;
      delete fixed.Advertiser_ID;
      delete fixed.Campaign_ID;
      delete fixed.Ad_Group_ID;
      delete fixed.Partner_ID;
      delete fixed.Campaign;
      delete fixed.Ad_Group;
      delete fixed.Creative;
      delete fixed.Creative_ID;

      return fixed;
    });
    return new DataResponse(report);
  }

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    // https://partner.thetradedesk.com/v3/portal/api/ref/post-myreports-reportexecution-query-advertisers
    // return new AsyncDataResponse(account.schedulerId);
    const client = TheTradeDeskAuth.getClient(account);
    if (!account.schedulerId || !account.advertisers) {
      return new DataResponse([]);
    }

    return await client.insightsReport(account.schedulerId);
  }

  // we can create task for all the client advertisers using one advertiser id
  // we create API schedule reports for all the client advertisers and get the report data using one of the client advertisers
  queries(account: TheTradeDeskAccount): Dictionary[] {
    const advertisers = account.advertisers ?? [];

    return [{schedule_advertiser_id: advertisers[0].id}];
  }

  reportQueries(account: TheTradeDeskAccount): Dictionary[] {
    const advertisers = account.advertisers ?? [];

    return advertisers.map(a => ({advertiser_id: a.id}));
  }
}
