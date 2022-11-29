import {Recommendation} from './Recommendation';

/**
 * Recommendations
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface Recommendations {
  /** Recommendation[] */
  Recommendation?: Array<Recommendation>;
}
