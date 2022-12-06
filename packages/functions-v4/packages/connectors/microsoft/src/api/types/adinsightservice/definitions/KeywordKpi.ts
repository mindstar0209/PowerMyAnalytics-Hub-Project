/**
 * KeywordKPI
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordKpi {
  /** xs:string */
  Device?: string;
  /** MatchType|xs:string|Exact,Phrase,Broad,Aggregate */
  MatchType?: string;
  /** AdPosition|xs:string|All,MainLine1,MainLine2,MainLine3,MainLine4,FirstPage1,FirstPage2,FirstPage3,FirstPage4,FirstPage5,FirstPage6,FirstPage7,FirstPage8,FirstPage9,FirstPage10,Aggregate */
  AdPosition?: string;
  /** xs:int */
  Clicks?: string;
  /** xs:long */
  Impressions?: string;
  /** xs:double */
  AverageCPC?: string;
  /** xs:double */
  CTR?: string;
  /** xs:double */
  TotalCost?: string;
  /** xs:double */
  AverageBid?: string;
}
