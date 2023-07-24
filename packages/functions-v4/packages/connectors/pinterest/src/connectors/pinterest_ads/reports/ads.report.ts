import {PinterestAdsDimensionsReport, PinterestAdsDimensionsReportConfig} from './_dimensions.report';
import {PinterestAccount} from '../../../pinterest.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {getUtmParams} from '@pma-functions/shared/src/utm/utm';

export class PinterestAdsAdsReport extends PinterestAdsDimensionsReport {
  type = 'ads';

  joins = {
    ad_groups: {isUnique: true, keys: ['AD_GROUP_ID']},
    campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']},
  };

  idKey = 'ad_id';
  dateFields = ['created_time', 'updated_time'];
  deleteFields = ['tracking_urls', 'rejected_reasons', 'rejection_labels'];

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsDimensionsReportConfig) {
    const report = await super.report(account, dateRange, config);

    return report.map(datum => {
      datum.utm = datum.ad.destination_url ? getUtmParams(datum.ad.destination_url) : {};

      return datum;
    });
  }
}
