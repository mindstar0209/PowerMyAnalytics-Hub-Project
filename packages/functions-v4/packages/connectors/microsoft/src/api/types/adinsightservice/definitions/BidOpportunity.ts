/**
 * BidOpportunity
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface BidOpportunity {
  /** xs:string */
  OpportunityKey?: string;
  /** xs:long */
  AdGroupId?: string;
  /** xs:long */
  CampaignId?: string;
  /** xs:double */
  CurrentBid?: string;
  /** xs:double */
  EstimatedIncreaseInClicks?: string;
  /** xs:double */
  EstimatedIncreaseInCost?: string;
  /** xs:long */
  EstimatedIncreaseInImpressions?: string;
  /** xs:long */
  KeywordId?: string;
  /** xs:string */
  MatchType?: string;
  /** xs:double */
  SuggestedBid?: string;
}
