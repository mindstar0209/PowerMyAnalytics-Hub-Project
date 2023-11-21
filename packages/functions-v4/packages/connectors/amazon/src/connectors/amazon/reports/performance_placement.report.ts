import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonBasePerformanceReport, buildV2Body, buildV3Body} from './_basePerformanceReport';
import {AmazonBody, campaignBiddingStrategy, spCampaignsType, V2Body} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';

export class AmazonPerformancePlacementReport extends AmazonBasePerformanceReport {
  type = 'performance_placement';

  joins = {campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId']}};

  async report(account: AmazonAdsAccount, dateRange: DateRange, config: AmazonAdsReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  recordType = 'campaigns';

  buildBody(config: AmazonAdsReportDataConfig, dateRange: DateRange, metrics: string[]): AmazonBody {
    if (config.campaignType === 'sp') {
      let columns = this.fieldsMapper.translate(metrics);
      const groupBy = ['campaign', 'campaignPlacement'];
      const reportTypeId = 'spCampaigns';
      columns = columns.concat(spCampaignsType);

      return buildV3Body(columns, reportTypeId, groupBy, dateRange);
    } else if (config.campaignType === 'sb') {
      const body: V2Body = {};
      body.creativeType = 'all';
      body.segment = 'placement';

      return buildV2Body(body, metrics, dateRange.end);
    } else {
      throw new Error('campaignType is missing');
    }
  }

  buildData(report: any, campaignType: string): any {
    if (campaignType === 'sp') {
      report.forEach((datum: any) => {
        datum.campaignStrategy = datum.campaignBiddingStrategy;
        delete datum.campaignBiddingStrategy;

        datum.campaignStrategy = campaignBiddingStrategy[datum.biddingStrategy];
      });
    }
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
