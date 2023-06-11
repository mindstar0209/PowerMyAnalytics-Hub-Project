import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {tiktokStatus} from '../constants';
import {pick} from 'lodash';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {TikTokAdsDimensionsReportConfig, TikTokBaseDimensionsReport} from './_baseDimensionsReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokAdsgroupsDimensionsReport extends TikTokBaseDimensionsReport {
  type = 'adsgroups_dimensions';
  path = 'adgroup/get/';

  joins = {campaigns_dimensions: {isUnique: true, keys: ['campaign_id']}};

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokAdsDimensionsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse) {
    return data.map((datum: any) => {
      const adGroupData: any = pick(datum, [
        'create_time',
        'modify_time',
        'schedule_start_time',
        'schedule_end_time',
        'schedule_type',
        'adgroup_id',
        'campaign_id',
        'adgroup_name',
        'bid_type',
        'conversion_bid',
        'budget',
        'budget_mode',
      ]);

      adGroupData.optimize_goal = datum.optimization_goal;
      adGroupData.bid = datum.bid_price;
      adGroupData.adgroup_status = tiktokStatus['adsgroups_dimensions'][datum.secondary_status];
      adGroupData.budget_mode = readableName(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX

      return adGroupData;
    });
  }
}
