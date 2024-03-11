import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonBody, V2Body} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonBasePerformanceReport, buildV2Body} from './_basePerformanceReport';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';

export class AmazonPerformanceAdsReport extends AmazonBasePerformanceReport {
  type = 'performance_ads';

  joins = {
    adGroups: {canUseQuery: true, isUnique: true, keys: ['adGroupId', 'profile_id']},
    campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'profile_id']},
  };

  recordType = 'ads';

  buildBody(config: AmazonAdsReportDataConfig, dateRange: DateRange, metrics: string[]): AmazonBody {
    const body: V2Body = {};
    body.creativeType = 'all';

    return buildV2Body(body, metrics, dateRange.end);
  }

  queries(account: AmazonAdsAccount): Dictionary[] {
    const adAccounts = account.profiles ?? [];

    return adAccounts.map(a => ({profile_id: a.id, campaignType: 'sb'}));
  }

  reportQueries(account: AmazonAdsAccount) {
    const adAccounts = account.profiles || [];
    return adAccounts.map(a => ({profile_id: a.id}));
  }
}
