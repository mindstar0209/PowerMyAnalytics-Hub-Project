import {KeywordEstimates} from './KeywordEstimates';

/**
 * AdGroupEstimate
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface AdGroupEstimate {
  /** xs:long */
  AdGroupId?: string;
  /** KeywordEstimates */
  KeywordEstimates?: KeywordEstimates;
}
