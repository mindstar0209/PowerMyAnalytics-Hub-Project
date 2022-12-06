import {BingDimensionsReport} from './_dimensions.report';

export class BingAdsDimensionsReport extends BingDimensionsReport {
  type = 'ads_dimensions';

  reportType = 'AdPerformanceReport';
  requiredFields = ['AdId', 'Clicks'];
  supportedFields = [
    'CampaignId',
    'AdGroupId',
    'AdId',
    'AdTitle',
    'AdStatus',
    'AdType',
    'AdDescription',
    'AdDescription2',
    'AdGroupStatus',
    'TitlePart1',
    'TitlePart2',
    'TitlePart3',
    'AdLabels',
    'Clicks',
  ];
}
