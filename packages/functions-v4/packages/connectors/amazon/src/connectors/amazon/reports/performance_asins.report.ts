import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonBasePerformanceReport, buildV2Body, buildV3Body} from './_basePerformanceReport';
import {amazonAdsAsinsReportMetrics, AmazonBody, V2Body} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';
import {amazonMWSMarketplaces} from '@pma-functions/connectors-amazonmws/src/connectors/amazonmws/constants';

export class AmazonPerformanceAsinsReport extends AmazonBasePerformanceReport {
  type = 'performance_asins';

  joins = {
    adGroups: {canUseQuery: true, isUnique: true, keys: ['adGroupId', 'profile_id']},
    campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'profile_id']},
  };

  recordType = 'asins';

  buildBody(
    config: AmazonAdsReportDataConfig,
    dateRange: DateRange,
    metrics: string[],
    profileType?: string
  ): AmazonBody {
    // #4042
    metrics = Array.from(amazonAdsAsinsReportMetrics[config.campaignType] as string[]);
    if (profileType === 'seller') {
      metrics.push('sku'); // sku field supported only for sellers (not for vendors)
    }
    if (config.campaignType === 'sp') {
      const columns = this.fieldsMapper.translate(metrics);

      const groupBy = ['asin'];
      const reportTypeId = 'spPurchasedProduct';
      const filters = [
        {
          field: 'keywordType',
          values: ['BROAD', 'PHRASE', 'EXACT'],
        },
      ];

      return buildV3Body(columns, reportTypeId, groupBy, dateRange, filters);
    } else if (config.campaignType === 'sd') {
      const body: V2Body = {};
      body.tactic = config.tactic;

      return buildV2Body(body, metrics, dateRange.end);
    } else {
      throw new Error('campaignType is missing');
    }
  }

  queries(account: AmazonAdsAccount): Dictionary[] {
    const adAccounts = account.profiles ?? [];

    const spConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sp'}));
    const sdPerformanceConfigs: any = adAccounts
      .filter(
        a => amazonMWSMarketplaces[a.marketplaceId] && amazonMWSMarketplaces[a.marketplaceId].supportSponsoredDisplayAds
      )
      .map(a => [
        {profile_id: a.id, campaignType: 'sd', tactic: 'T00020'},
        {profile_id: a.id, campaignType: 'sd', tactic: 'T00030'},
      ])
      .flat();

    return spConfigs.concat(sdPerformanceConfigs);
  }

  reportQueries(account: AmazonAdsAccount) {
    const adAccounts = account.profiles || [];
    return adAccounts.map(a => ({profile_id: a.id}));
  }
}
