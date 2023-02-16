import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {OutbrainAccount} from '../../../outbrain.account';
import moment from 'moment-timezone';
import {_baseReport, OutbrainCampaignsReportConfig} from './_base.report';

export class OutbrainPerformanceReport extends _baseReport {
  type = 'performance';
  endpoint = 'periodic';
  params = {breakdown: 'daily'};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const diff = Boolean(moment(new Date()).diff(moment(new Date(dateRange.start)), 'hours') + 1 < 48);
    if (diff) {
      return new DataResponse([]);
    }

    const performance = await super.report(account, dateRange, config);
    // let report;
    //!config.fields
    // because of rate limit, if empty array result of 'performance' -> update DB with null rows
    // if (!performance?.data.campaignResults.length && config.type === 'performance') {
    //   const dates = splitDateRange(dateRange, 1).map(d => d.start);
    //   report = dates.map(date => ({date}));
    //   return new DataResponse(report, performance.extras);
    // }
    return performance;
  }

  buildData(data: any[], startDate?: string): any[] {
    const report = data
      .map((campaign: any) => {
        return campaign.results.map((datum: any) => {
          return {
            date: datum.metadata.id,
            campaign_id: campaign.campaignId,
            ...datum.metrics,
          };
        });
      })
      .reduce((a: any, b: any) => a.concat(b), []);
    return report;
  }

  // queries(account: OutbrainAccount) {
  //   // TODO
  //   /*
  //           const marketers = account.marketers || [];
  //       const configs = marketers.map(a => ({ marketer_id: a.id }));
  //       const performanceConfigs = marketers.map(a => ({ marketer_id: a.id, conversion_type: '' }));
  //       const tasks = {};
  //       outbrainDimensionsTypes.forEach(t => (tasks[t] = configs));
  //       outbrainPerformanceTypes.forEach(t => (tasks[t] = performanceConfigs));
  //       return tasks;
  //
  //   */
  //   return [];
  // }
}
