import {PinterestAdsInsightsReport, PinterestAdsInsightsReportConfig} from './_insights.report';
import {PinterestAccount} from '../../../pinterest.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import * as url from 'url';

export class PinterestAdsAdsReport extends PinterestAdsInsightsReport {
  type = 'ads';

  joins = {
    ad_groups: {isUnique: true, keys: ['AD_GROUP_ID'], extra: {campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']}}},
    campaigns: {isUnique: true, keys: ['CAMPAIGN_ID']},
  };

  idKey = 'ad_id';
  dateFields = ['created_time', 'updated_time'];
  deleteFields = ['tracking_urls', 'rejected_reasons', 'rejection_labels'];

  async report(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsInsightsReportConfig) {
    const report = await super.report(account, dateRange, config);

    return report.map(datum => {
      const utm: any = {};
      if (datum.ad.destination_url.includes('utm_source')) {
        const params = new URLSearchParams(url.parse(datum.ad.destination_url).query || undefined);
        utm.source = params.get('utm_source');
        utm.medium = params.get('utm_medium');
        utm.campaign = params.get('utm_campaign');
        utm.content = params.get('utm_content');
        utm.term = params.get('utm_term');
      }
      datum.utm = utm;

      return datum;
    });
  }
}
