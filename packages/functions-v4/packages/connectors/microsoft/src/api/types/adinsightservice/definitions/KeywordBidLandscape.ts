import {StartDate} from './StartDate';
import {BidLandscapePoints} from './BidLandscapePoints';

/**
 * KeywordBidLandscape
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordBidLandscape {
  /** xs:long */
  KeywordId?: string;
  /** StartDate */
  StartDate?: StartDate;
  /** EndDate */
  EndDate?: StartDate;
  /** BidLandscapePoints */
  BidLandscapePoints?: BidLandscapePoints;
}
