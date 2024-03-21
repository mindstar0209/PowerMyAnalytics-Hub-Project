import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonBasePerformanceReport, buildV2Body, buildV3Body} from './_basePerformanceReport';
import {amazonAdsReportAdditionalMetrics, amazonAdsSBVideoMetrics, AmazonBody, V2Body} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';

export class AmazonPerformanceKeywordsReport extends AmazonBasePerformanceReport {
  type = 'performance_keywords';

  joins = {
    adGroups: {canUseQuery: true, isUnique: true, keys: ['adGroupId', 'profile_id']},
    campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'profile_id']},
  };

  recordType = 'keywords';

  buildBody(
    config: AmazonAdsReportDataConfig,
    dateRange: DateRange,
    metrics: string[],
    profileType?: string
  ): AmazonBody {
    if (config.campaignType === 'sp') {
      metrics = metrics.concat('query');
      const columns = this.fieldsMapper.translate(metrics);

      const groupBy = ['searchTerm'];
      const reportTypeId = 'spSearchTerm';
      const filters = [
        {
          field: 'keywordType',
          values: ['BROAD', 'PHRASE', 'EXACT'],
        },
      ];

      return buildV3Body(columns, reportTypeId, groupBy, dateRange, filters);
    } else if (config.campaignType === 'sb') {
      const additionalMetrics = amazonAdsReportAdditionalMetrics[config.type] || [];

      const body: V2Body = {};
      body.creativeType = 'all';
      body.segment = 'placement';
      const metrics = [
        'campaignId',
        'clicks',
        'cost',
        'impressions',
        'attributedConversions14d',
        'attributedSales14d',
      ].concat(amazonAdsSBVideoMetrics, additionalMetrics);

      return buildV2Body(body, metrics, dateRange.end);
    } else {
      throw new Error('campaignType is missing');
    }
  }

  buildData(report: any, campaignType: string): any {
    report.forEach((datum: any) => {
      datum.keywordId = datum.targetId;
      datum.keywordText = campaignType === 'sp' ? datum.targetingExpression : datum.keywordText;
      delete datum.targetId;
      delete datum.targetingExpression;
    });
  }

  queries(account: AmazonAdsAccount): Dictionary[] {
    const adAccounts = account.profiles ?? [];

    const spConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sp'}));
    const sbConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sb'}));

    return spConfigs.concat(sbConfigs);
  }

  reportQueries(account: AmazonAdsAccount) {
    const adAccounts = account.profiles || [];
    return adAccounts.map(a => ({profile_id: a.id}));
  }
}
