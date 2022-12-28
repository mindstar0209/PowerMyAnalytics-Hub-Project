import {Keyword} from './Keyword';

/**
 * KeywordEstimator
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordEstimator {
  /** Keyword */
  Keyword?: Keyword;
  /** xs:double */
  MaxCpc?: string;
}
