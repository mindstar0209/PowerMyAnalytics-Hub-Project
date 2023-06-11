import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {tiktokOnOffStatus, tiktokStatus} from '../constants';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {TikTokAdsDimensionsReportConfig, TikTokBaseDimensionsReport} from './_baseDimensionsReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokCampaignsDimensionsReport extends TikTokBaseDimensionsReport {
  type = 'campaigns_dimensions';
  path = 'campaign/get/';

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokAdsDimensionsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse) {
    return data.map((datum: any) => {
      delete datum.advertiser_id;

      datum.status = tiktokStatus['campaigns_dimensions'][datum.secondary_status];
      datum.budget_mode = readableName(datum.budget_mode.substring(12)); // enum BUDGET_MODE_XXXXX
      datum.opt_status = tiktokOnOffStatus[datum.operation_status];

      return datum;
    });
  }
}
