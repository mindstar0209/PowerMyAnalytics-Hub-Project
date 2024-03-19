import {DateRange} from '@pma/shared/interfaces/date-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport, TheTradeDeskReportConfig} from './_baseReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {pick} from 'lodash';

export class TheTradeDeskAdGroupsReport extends TheTradeDeskBaseReport {
  type = 'adgroups';
  path = 'adgroup';

  groupKeys = ['advertiser_id'];

  joins = {
    campaigns: {canUseQuery: true, isUnique: true, keys: ['CampaignId', 'advertiser_id']},
  };

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse): DataResponse {
    return data.map((datum: any) => {
      const adgroupData: any = pick(datum, [
        'CampaignId',
        'AdGroupId',
        'AdGroupName',
        'CampaignType',
        'IsEnabled',
        'IsHighFillRate',
        'AreFutureKoaFeaturesEnabled',
        'PredictiveClearingEnabled',
        'UseIdentityAlliance',
      ]);
      adgroupData.date = datum.CreatedAtUTC;
      adgroupData.AdGroup = {
        Description: datum.Description,
        Availability: datum.Availability,
        CreatedAtUTC: datum.CreatedAtUTC,
        LastUpdatedAtUTC: datum.LastUpdatedAtUTC,
        BudgetInImpressions: datum.BudgetInImpressions,
        BudgetInAdvertiserCurrency: datum.BudgetInAdvertiserCurrency,
        CustomLabels: datum.CustomLabels.join(','),
      };

      return adgroupData;
    });
  }

  queries(account: TheTradeDeskAccount) {
    return [];
  }

  reportQueries(account: TheTradeDeskAccount) {
    return super.queries(account);
  }
}
