import {StartDate} from './StartDate';
import {BidLandscapePoints} from './BidLandscapePoints';

/**
 * AdGroupBidLandscape
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface AdGroupBidLandscape {
  /** xs:long */
  AdGroupId?: string;
  /** AdGroupBidLandscapeType|xs:string|Uniform,DefaultBidOnly */
  AdGroupBidLandscapeType?: string;
  /** StartDate */
  StartDate?: StartDate;
  /** EndDate */
  EndDate?: StartDate;
  /** BidLandscapePoints */
  BidLandscapePoints?: BidLandscapePoints;
}
