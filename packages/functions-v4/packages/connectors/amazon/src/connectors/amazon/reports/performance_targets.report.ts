import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonBasePerformanceReport, buildV3Body} from './_basePerformanceReport';
import {AmazonBody} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';

export class AmazonPerformanceTargetsReport extends AmazonBasePerformanceReport {
  type = 'performance_targets';

  joins = {
    adGroups: {canUseQuery: true, isUnique: true, keys: ['adGroupId', 'profile_id']},
    campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'profile_id']},
  };

  recordType = 'targets';

  buildBody(config: AmazonAdsReportDataConfig, dateRange: DateRange, metrics: string[]): AmazonBody {
    const columns = this.fieldsMapper.translate(metrics);
    const groupBy = ['searchTerm'];
    const reportTypeId = 'spSearchTerm';
    const filters = [
      {
        field: 'keywordType',
        values: ['TARGETING_EXPRESSION', 'TARGETING_EXPRESSION_PREDEFINED'],
      },
    ];

    return buildV3Body(columns, reportTypeId, groupBy, dateRange, filters);
  }

  queries(account: AmazonAdsAccount): Dictionary[] {
    const adAccounts = account.profiles ?? [];

    return adAccounts.map(a => ({profile_id: a.id, campaignType: 'sp'}));
  }

  reportQueries(account: AmazonAdsAccount) {
    const adAccounts = account.profiles || [];
    return adAccounts.map(a => ({profile_id: a.id}));
  }
}
