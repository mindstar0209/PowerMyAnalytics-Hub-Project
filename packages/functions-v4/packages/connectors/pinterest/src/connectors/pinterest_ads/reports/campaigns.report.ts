import {PinterestAdsInsightsReport} from './_insights.report';

export class PinterestAdsCampaignsReport extends PinterestAdsInsightsReport {
  type = 'campaigns';

  idKey = 'campaign_id';
  dateFields = ['created_time', 'start_time', 'end_time', 'updated_time'];
  currencyFields = ['daily_spend_cap', 'lifetime_spend_cap'];
  deleteFields = ['tracking_urls'];
}
