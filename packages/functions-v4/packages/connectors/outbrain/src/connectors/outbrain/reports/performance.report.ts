import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {_baseReport, OutbrainCampaignsReportConfig} from './_base.report';
import moment from 'moment';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class OutbrainPerformanceReport extends _baseReport {
  type = 'performance';
  endpoint = 'periodic';
  params = {breakdown: 'daily'};

  isCache = true;
  isOverrideDb = true;

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    // because of rate limit, prevent live request for today and yesterday (break the report because of ~14 components)
    const diff = Boolean(moment(new Date()).diff(moment(new Date(dateRange.start)), 'hours') + 1 < 48);
    if (config.fields && diff) {
      return new DataResponse([]);
    } else {
      return await super.report(account, dateRange, config);
    }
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
}
