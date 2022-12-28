/**
 * Keyword
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface Keyword {
  /** xs:long */
  Id?: string;
  /** MatchType|xs:string|Exact,Phrase,Broad,Aggregate */
  MatchType?: string;
  /** xs:string */
  Text?: string;
}
