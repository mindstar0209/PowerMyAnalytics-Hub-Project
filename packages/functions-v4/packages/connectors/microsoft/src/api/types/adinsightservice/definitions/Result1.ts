import {Segments} from './Segments';
import {Entries} from './Entries';

/**
 * Result
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface Result1 {
  /** Segments */
  Segments?: Segments;
  /** Entries */
  Entries?: Entries;
  /** xs:double */
  UsedImpressions?: string;
  /** xs:double */
  UsedKeywords?: string;
}
