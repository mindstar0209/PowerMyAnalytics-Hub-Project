import {KeywordKpIs} from './KeywordKpIs';

/**
 * KeywordHistoricalPerformance
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordHistoricalPerformance {
  /** xs:string */
  Keyword?: string;
  /** KeywordKPIs */
  KeywordKPIs?: KeywordKpIs;
}
