import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {OutbrainAccount} from '../../../outbrain.account';
import {_baseReport, OutbrainReportDataConfig} from './_base.report';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

export class OutbrainPerformanceContentReport extends _baseReport {
  type = 'performance_content';
  params: any;
  endpoint: any;

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainReportDataConfig) {
    const client = OutbrainAuth.getClient(account);
    const performanceContent = await client.performanceContent(dateRange, config);

    this.buildConversionMetrics(performanceContent);

    const startDate = toShortISO(dateRange.start);

    const report = performanceContent
      .map((campaign: any) => {
        delete campaign.metadata.imageMetadata;
        return {
          date: startDate,
          promoted_link: campaign.metadata,
          campaign_id: campaign.metadata.campaignId,
          text: campaign.metadata.title,
          ...campaign.metrics,
        };
      })
      .flatten();

    super.removingFormulas(report);

    return report;
  }

  buildData(res: DataResponse, startDate?: string): DataResponse {
    return new DataResponse([]);
  }
}
