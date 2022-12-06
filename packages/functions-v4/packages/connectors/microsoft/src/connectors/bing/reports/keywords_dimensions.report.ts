import {BingDimensionsReport} from './_dimensions.report';

export class BingKeywordsDimensionsReport extends BingDimensionsReport {
  type = 'keywords_dimensions';

  reportType = 'KeywordPerformanceReport';
  requiredFields = ['KeywordId', 'Clicks'];
  supportedFields = ['KeywordId', 'Keyword', 'KeywordStatus', 'KeywordLabels', 'Clicks'];
}
