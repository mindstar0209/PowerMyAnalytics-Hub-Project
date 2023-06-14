import {DateRange} from '@pma/shared/interfaces/date-range';
import {TikTokAccount} from '../../../tiktok.account';
import {tiktokStatus} from '../constants';
import {pick} from 'lodash';
import {TikTokReportDataConfig, TikTokBaseDimensionsReport, TikTokDimensionParams} from './_baseDimensionsReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class TikTokAdsDimensionsReport extends TikTokBaseDimensionsReport {
  type = 'ads_dimensions';
  path = 'ad/get/';

  joins = {
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildParams(config: TikTokReportDataConfig): TikTokDimensionParams {
    const params = super.buildParams(config);
    params.filtering = JSON.stringify({primary_status: 'STATUS_ALL'}); // get also deleted ads
    return params;
  }
  buildData(data: DataResponse) {
    return data.map((datum: any) => {
      const adData: any = pick(datum, [
        'ad_id',
        'adgroup_id',
        'campaign_id',
        'create_time',
        'modify_time',
        'landing_page_url',
        'ad_text',
        'ad_name',
        'call_to_action',
      ]);

      adData.ad_status = tiktokStatus['ads_dimensions'][datum.secondary_status];

      // TODO host for images ids (need to be tested): https://p21-ad-sg.ibyteimg.com/origin/${image_id}
      // TODO: http://p0.ipstatp.com/origin/${image_id}
      if (datum.image_ids.length && datum.image_ids[0]) {
        adData.image_url = `http://p0.ipstatp.com/origin/${datum.image_ids[0]}`;
      }

      return adData;
    });
  }
}
