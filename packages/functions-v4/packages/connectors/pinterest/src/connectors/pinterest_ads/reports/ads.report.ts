import {PinterestAdsDimensionsReport, PinterestAdsDimensionsReportConfig} from './_dimensions.report';
import {PinterestAccount} from '../../../pinterest.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import * as urlLib from 'url';

function getUtmParams(url: string) {
  const utm: Record<string, string> = {};
  if (!url) {
    return utm;
  }

  const params = new URLSearchParams(urlLib.parse(url).query || undefined);
  for (const [key, value] of params.entries()) {
    if (key.startsWith('utm_')) {
      utm[key.slice('utm_'.length)] = value; // Removes 'utm_' from the key 'utm_campaign' -> 'campaign'
    }
  }
  return utm;
}

export class PinterestAdsAdsReport extends PinterestAdsDimensionsReport {
  type = 'ads';

  joins = {
    ad_groups: {isUnique: true, keys: ['AD_GROUP_ID'], extra: {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}}},
    campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']},
  };

  idKey = 'ad_id';
  dateFields = ['created_time', 'updated_time'];
  deleteFields = ['tracking_urls', 'rejected_reasons', 'rejection_labels'];

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsDimensionsReportConfig) {
    const report = await super.report(account, dateRange, config);

    return report.map(datum => {
      datum.utm = getUtmParams(datum.ad.destination_url);

      return datum;
    });
  }
}
