/**
 * KeywordOpportunity
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordOpportunity {
  /** xs:string */
  OpportunityKey?: string;
  /** xs:long */
  AdGroupId?: string;
  /** xs:string */
  AdGroupName?: string;
  /** xs:long */
  CampaignId?: string;
  /** xs:string */
  CampaignName?: string;
  /** xs:double */
  Competition?: string;
  /** xs:double */
  EstimatedIncreaseInClicks?: string;
  /** xs:double */
  EstimatedIncreaseInCost?: string;
  /** xs:long */
  EstimatedIncreaseInImpressions?: string;
  /** xs:int */
  MatchType?: string;
  /** xs:long */
  MonthlySearches?: string;
  /** xs:double */
  SuggestedBid?: string;
  /** xs:string */
  SuggestedKeyword?: string;
}
