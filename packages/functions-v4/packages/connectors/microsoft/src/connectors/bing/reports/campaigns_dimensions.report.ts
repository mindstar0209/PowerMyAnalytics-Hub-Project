import {BingDimensionsReport} from './_dimensions.report';

export class BingCampaignsDimensionsReport extends BingDimensionsReport {
  type = 'campaigns_dimensions';

  reportType = 'CampaignPerformanceReport';
  requiredFields = ['CampaignId', 'Clicks'];
  supportedFields = ['CampaignId', 'CampaignName', 'CampaignStatus', 'CampaignType', 'CampaignLabels', 'Clicks'];
}
