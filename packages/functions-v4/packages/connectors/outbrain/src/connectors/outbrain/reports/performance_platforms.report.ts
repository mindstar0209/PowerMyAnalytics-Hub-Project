import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {BasePerformanceReport, OutbrainReportDataConfig} from './_base.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class OutbrainPerformancePlatformsReport extends BasePerformanceReport {
  type = 'performance_platforms';

  endpoint = 'platforms';

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse, startDate: string): DataResponse {
    return data
      .map((campaign: any) => {
        return campaign.results.map((datum: any) => {
          return {
            date: startDate,
            platform: datum.metadata.platform,
            campaign_id: campaign.campaignId,
            ...datum.metrics,
          };
        });
      })
      .flatten();
  }
}
