import {KeywordEstimators} from './KeywordEstimators';

/**
 * AdGroupEstimator
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface AdGroupEstimator {
  /** xs:long */
  AdGroupId?: string;
  /** KeywordEstimators */
  KeywordEstimators?: KeywordEstimators;
  /** xs:double */
  MaxCpc?: string;
}
