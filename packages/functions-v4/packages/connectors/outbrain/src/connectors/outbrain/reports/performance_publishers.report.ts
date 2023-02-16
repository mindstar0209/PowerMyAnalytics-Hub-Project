import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {OutbrainCampaignsReportConfig, _baseReport} from './_base.report';

export class OutbrainPerformancePublishersReport extends _baseReport {
  type = 'performance_publishers';
  params: any;
  endpoint = ' publishers';

  // dataAvailabilityDescription = ''; // TODO remove if default
  // dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const performancePublishere = await super.report(account, dateRange, config);
    return performancePublishere;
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
