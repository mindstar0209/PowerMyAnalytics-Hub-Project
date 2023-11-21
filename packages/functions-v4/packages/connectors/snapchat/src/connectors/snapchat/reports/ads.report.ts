import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {validateAdAccount} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {SnapchatDimensionsReportDataConfig} from '../constants';
import {SnapchatBaseDimensionsReport} from './_base.dimensions.report';

export class SnapchatAdsReport extends SnapchatBaseDimensionsReport {
  type = 'ads';

  joins = {
    adsquads: {isUnique: true, keys: ['ad_squad_id']},
    creatives: {isUnique: true, keys: ['creative_id']},
  };

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatDimensionsReportDataConfig) {
    validateAdAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    // https://marketingapi.snapchat.com/docs/#get-all-ads-under-a-campaign
    const ads = await client.requestReports(this.type, config.ad_account, config.page);

    const report = ads.data.map((entity: any) => {
      const fixed = entity['ad'];
      fixed.ad_id = fixed.id;
      fixed.ad_name = fixed.name;

      delete fixed.id;
      delete fixed.name;

      if ('review_status_reasons' in fixed) {
        fixed.review_status_reasons = fixed.review_status_reasons.join(' ');
      }

      return fixed;
    });

    return new DataResponse(report, ads.extras);
  }
}
