import {KeywordEstimatedBids1} from './KeywordEstimatedBids1';
import {EstimatedBidAndTraffic} from './EstimatedBidAndTraffic';

/** GetEstimatedBidByKeywordsResponse */
export interface GetEstimatedBidByKeywordsResponse {
  /** KeywordEstimatedBids */
  KeywordEstimatedBids?: KeywordEstimatedBids1;
  /** AdGroupEstimatedBid */
  AdGroupEstimatedBid?: EstimatedBidAndTraffic;
}
