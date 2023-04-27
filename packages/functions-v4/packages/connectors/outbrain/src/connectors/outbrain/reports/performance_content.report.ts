import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {buildConversionMetrics, OutbrainReportDataConfig, removeFormulas} from './_base.report';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';

export class OutbrainPerformanceContentReport extends ConnectorReport<OutbrainAccount, OutbrainReportDataConfig> {
  type = 'performance_content';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainReportDataConfig) {
    const client = OutbrainAuth.getClient(account);
    const performanceContent = await client.performanceContent(dateRange, config);

    buildConversionMetrics(performanceContent);

    const startDate = toShortISO(dateRange.start);

    const report = performanceContent
      .map((campaign: any) => {
        const promoted_link_cachedImageUrl = campaign.metadata.imageMetadata.requestedImageUrl;
        delete campaign.metadata.imageMetadata;

        return {
          date: startDate,
          promoted_link: campaign.metadata,
          campaign_id: campaign.metadata.campaignId,
          promoted_link_text: campaign.metadata.title,
          promoted_link_cachedImageUrl,
          ...campaign.metrics,
        };
      })
      .flatten();

    removeFormulas(report);

    return report;
  }

  queries(account: OutbrainAccount) {
    return [];
  }

  reportQueries(account: OutbrainAccount) {
    const marketers = account.marketers ?? [];
    return marketers.map(a => ({
      marketer_id: a.id,
      conversion_type: '',
    }));
  }
}
