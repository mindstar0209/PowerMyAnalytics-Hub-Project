import {Keyword} from './Keyword';
import {Maximum} from './Maximum';

/**
 * KeywordEstimate
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordEstimate {
  /** Keyword */
  Keyword?: Keyword;
  /** Maximum */
  Maximum?: Maximum;
  /** Minimum */
  Minimum?: Maximum;
}
