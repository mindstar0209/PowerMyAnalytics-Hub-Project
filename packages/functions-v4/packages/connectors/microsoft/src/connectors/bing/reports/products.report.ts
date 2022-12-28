import {BingPerformanceReport} from './_performance.report';

export class BingProductsReport extends BingPerformanceReport {
  type = 'products';

  reportType = 'ProductDimensionPerformanceReport';
  requiredFields = ['MerchantProductId', 'Conversions'];
  supportedFields = [
    'TimePeriod',
    'CampaignId',
    'AdGroupId',
    'AdId',
    'CurrencyCode',
    'DeviceType',
    'Language',
    'MerchantProductId',
    'Title',
    'Condition',
    'Brand',
    'Price',
    'ProductType1',
    'ProductType2',
    'ProductType3',
    'ProductType4',
    'ProductType5',
    'ProductCategory1',
    'ProductCategory2',
    'ProductCategory3',
    'ProductCategory4',
    'ProductCategory5',
    'Impressions',
    'Clicks',
    'Spend',
    'Conversions',
    'Revenue',
    'CountryOfSale',
    'TopVsOther',
    'BidStrategyType',
  ];
}
