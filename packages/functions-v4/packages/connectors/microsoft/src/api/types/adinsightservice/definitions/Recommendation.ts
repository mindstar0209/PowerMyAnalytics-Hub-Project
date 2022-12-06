/**
 * Recommendation
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface Recommendation {
  /** xs:long */
  AccountId?: string;
  /** xs:long */
  AdGroupId?: string;
  /** xs:long */
  CampaignId?: string;
  /** xs:long */
  CurrentClicks?: string;
  /** xs:long */
  CurrentConversions?: string;
  /** xs:double */
  CurrentCost?: string;
  /** xs:long */
  CurrentImpressions?: string;
  /** xs:long */
  EstimatedIncreaseInClicks?: string;
  /** xs:long */
  EstimatedIncreaseInConversions?: string;
  /** xs:double */
  EstimatedIncreaseInCost?: string;
  /** xs:long */
  EstimatedIncreaseInImpressions?: string;
  /** xs:string */
  RecommendationHash?: string;
  /** xs:string */
  RecommendationId?: string;
  /** xs:string */
  RecommendationType?: string;
}
