import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonBasePerformanceReport, buildV2Body, buildV3Body} from './_basePerformanceReport';
import {AmazonBody, campaignBiddingStrategy, spCampaignReportIdFields, V2Body} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';
import {amazonMWSMarketplaces} from '@pma-functions/connectors-amazonmws/src/connectors/amazonmws/constants';

export class AmazonPerformanceAdGroupsReport extends AmazonBasePerformanceReport {
  type = 'performance_adGroups';

  joins = {
    adGroups: {canUseQuery: true, isUnique: true, keys: ['adGroupId', 'profile_id']},
    campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'profile_id']},
  };

  recordType = 'adGroups';

  buildBody(config: AmazonAdsReportDataConfig, dateRange: DateRange, metrics: string[]): AmazonBody {
    if (config.campaignType === 'sp') {
      let columns = this.fieldsMapper.translate(metrics);
      const groupBy = ['adGroup', 'campaign'];
      const reportTypeId = 'spCampaigns';
      columns = columns.concat(spCampaignReportIdFields);

      return buildV3Body(columns, reportTypeId, groupBy, dateRange);
    } else {
      const body: V2Body = {};
      if (config.campaignType === 'sb') {
        body.creativeType = 'all';
      } else {
        body.tactic = config.tactic;
      }
      return buildV2Body(body, metrics, dateRange.end);
    }
  }

  buildData(report: any, campaignType: string): any {
    if (campaignType === 'sp') {
      report.forEach((datum: any) => {
        datum.campaignStrategy = campaignBiddingStrategy[datum.biddingStrategy];
        delete datum.biddingStrategy;
      });
    }
  }

  queries(account: AmazonAdsAccount): Dictionary[] {
    const adAccounts = account.profiles ?? [];

    const spConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sp'}));
    const sbConfigs: any = adAccounts.map(a => ({profile_id: a.id, campaignType: 'sb'}));
    const sdPerformanceConfigs: any = adAccounts
      .filter(
        a => amazonMWSMarketplaces[a.marketplaceId] && amazonMWSMarketplaces[a.marketplaceId].supportSponsoredDisplayAds
      )
      .map(a => [
        {profile_id: a.id, campaignType: 'sd', tactic: 'T00020'},
        {profile_id: a.id, campaignType: 'sd', tactic: 'T00030'},
      ])
      .flat();

    return spConfigs.concat(sbConfigs, sdPerformanceConfigs);
  }

  reportQueries(account: AmazonAdsAccount) {
    const adAccounts = account.profiles || [];
    return adAccounts.map(a => ({profile_id: a.id}));
  }
}
