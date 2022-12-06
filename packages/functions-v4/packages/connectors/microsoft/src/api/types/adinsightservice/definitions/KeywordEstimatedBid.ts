import {EstimatedBids} from './EstimatedBids';

/**
 * KeywordEstimatedBid
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordEstimatedBid {
  /** xs:string */
  Keyword?: string;
  /** EstimatedBids */
  EstimatedBids?: EstimatedBids;
}
