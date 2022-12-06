import {BingDimensionsReport} from './_dimensions.report';

export class BingAdGroupsDimensionsReport extends BingDimensionsReport {
  type = 'adgroups_dimensions';

  reportType = 'AdGroupPerformanceReport';
  requiredFields = ['AdGroupId', 'Clicks'];
  supportedFields = ['CampaignId', 'AdGroupId', 'AdGroupName', 'AdGroupLabels', 'Clicks'];
}
