import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {_baseReport, OutbrainCampaignsReportConfig} from './_base.report';

export class OutbrainPerformancePublishersReport extends _baseReport {
  type = 'performance_publishers';
  params = {};
  endpoint = 'publishers';

  isCache = false;
  isOverrideDb = false;
  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    return await super.report(account, dateRange, config);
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
}
