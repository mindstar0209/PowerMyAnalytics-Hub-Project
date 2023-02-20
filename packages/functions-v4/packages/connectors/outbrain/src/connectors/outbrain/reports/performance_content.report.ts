import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {OutbrainAccount} from '../../../outbrain.account';
import {_baseReport, OutbrainCampaignsReportConfig} from './_base.report';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

export class OutbrainPerformanceContentReport extends _baseReport {
  type = 'performance_content';
  params: any;
  endpoint: any;

  isCache = false;
  isOverrideDb = false;

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const client = OutbrainAuth.getClient(account);
    const performanceContent = await client.performanceContent(dateRange, config);

    this.buildConversionMetrics(performanceContent.data.results);

    const startDate = toShortISO(dateRange.start);

    const report = performanceContent.data.results
      .map((campaign: any) => {
        return {
          date: startDate,
          promoted_link: campaign.metadata,
          campaign_id: campaign.metadata.campaignId,
          ...campaign.metrics,
        };
      })
      .reduce((a: any, b: any) => a.concat(b), []);

    return new DataResponse(report, performanceContent.extras);
  }

  buildData(data: any[], startDate?: string): any[] {
    const report = data
      .map((campaign: any) => {
        return campaign.results.map((datum: any) => {
          return {
            date: startDate,
            promoted_link: datum.metadata,
            campaign_id: datum.metadata.campaignId,
            ...datum.metrics,
          };
        });
      })
      .reduce((a: any, b: any) => a.concat(b), []);
    return report;
  }
}
