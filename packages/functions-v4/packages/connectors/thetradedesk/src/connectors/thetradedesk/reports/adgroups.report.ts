import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport} from './_baseReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {pick} from 'lodash';

export class TheTradeDeskAdGroupsReport extends TheTradeDeskBaseReport {
  type = 'adgroups';
  path = 'adgroup';

  groupKeys = ['advertiser_id'];

  joins = {
    campaigns: {canUseQuery: true, isUnique: true, keys: ['CampaignId', 'advertiser_id']},
  };

  buildData(data: DataResponse): DataResponse {
    return data.map((datum: any) => {
      const adgroupData: any = pick(datum, ['CampaignId', 'AdGroupId', 'AdGroupName', 'CampaignType']);
      adgroupData.date = datum.CreatedAtUTC;
      adgroupData.AdGroup = {
        Description: datum.Description,
        Availability: datum.Availability,
        CreatedAtUTC: datum.CreatedAtUTC,
        LastUpdatedAtUTC: datum.LastUpdatedAtUTC,
        BudgetInImpressions: datum.BudgetInImpressions,
        BudgetInAdvertiserCurrency: datum.BudgetInAdvertiserCurrency,
        CustomLabels: datum.CustomLabels.join(','),
        IsEnabled: datum.IsEnabled ? 1 : 0,
        PredictiveClearingEnabled: datum.PredictiveClearingEnabled ? 1 : 0,
        AreFutureKoaFeaturesEnabled: datum.AreFutureKoaFeaturesEnabled ? 1 : 0,
        UseIdentityAlliance: datum.UseIdentityAlliance ? 1 : 0,
        IsHighFillRate: datum.IsHighFillRate ? 1 : 0,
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
