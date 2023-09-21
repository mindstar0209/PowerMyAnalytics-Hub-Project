import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {validateAndGetADAccount} from './util';
import {SnapchatAccountReport} from './_baseAdAccountsReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {SnapchatReportDataConfig} from '../constants';

export class SnapchatAdsReport extends SnapchatAccountReport {
  type = 'ads';

  joins = {
    adsquads: {isUnique: true, keys: ['ad_squad_id']},
    creatives: {isUnique: true, keys: ['creative_id']},
  };

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatReportDataConfig) {
    validateAndGetADAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    const req = await client.ads(config.page, config.ad_account);

    const report = req.data.map((entity: any) => {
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
    return new DataResponse(report, req.extras);
  }
}
