import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {TikTokAccount} from '../../../tiktok.account';
import {buildParams, TikTokReportDataConfig, tiktokStatus} from '../constants';
import {TikTokAuth} from '../../../auth/tiktok.auth';
import {pick} from 'lodash';
import * as httpErrors from 'http-errors';

export class TikTokAdsDimensionsReport extends DateInvariantConnectorReport<TikTokAccount> {
  type = 'ads_dimensions';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity};

  joins = {
    adsgroups_dimensions: {isUnique: true, keys: ['adgroup_id']},
    campaigns_dimensions: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: TikTokAccount, dateRange: DateRange, config: TikTokReportDataConfig) {
    const adAccount = (account.advertisers || []).find(a => a.id === config.account_id);
    if (!adAccount) {
      throw new httpErrors.BadRequest('Ad account not found');
    }
    const client = TikTokAuth.getClient(account);
    const filtering = JSON.stringify({primary_status: 'STATUS_ALL'}); // get also deleted ads
    const params = buildParams(config.account_id, config.page, filtering);
    const adsDimensions = await client.ads(params);

    return adsDimensions.map((datum: any) => {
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
      adData.image_url = `http://p0.ipstatp.com/origin/${datum.image_ids[0]}`;
      return adData;
    });
  }

  queries(account: TikTokAccount) {
    const accounts = account.advertisers || [];

    return accounts.map(a => ({account_id: a.id}));
  }
}
