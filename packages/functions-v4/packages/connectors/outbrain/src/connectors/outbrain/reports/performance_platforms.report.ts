import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {_baseReport, OutbrainCampaignsReportConfig} from './_base.report';

export class OutbrainPerformancePlatformsReport extends _baseReport {
  type = 'performance_platforms';
  params: any;
  endpoint = 'platforms';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const performance_platforms = await super.report(account, dateRange, config);
    return performance_platforms;
  }

  buildData(data: any[], startDate?: string): any[] {
    const report = data
      .map((campaign: any) => {
        return campaign.results.map((datum: any) => {
          return {
            date: startDate,
            publisher: datum.metadata,
            campaign_id: campaign.campaignId,
            ...datum.metrics,
          };
        });
      })
      .reduce((a: any, b: any) => a.concat(b), []);
    return report;
  }

  // queri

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
