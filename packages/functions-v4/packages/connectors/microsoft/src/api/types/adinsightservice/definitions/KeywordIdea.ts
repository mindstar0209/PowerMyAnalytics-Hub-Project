import {KeywordIds} from './KeywordIds';

/**
 * KeywordIdea
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordIdea {
  /** xs:long */
  AdGroupId?: string;
  /** xs:string */
  AdGroupName?: string;
  /** xs:double */
  AdImpressionShare?: string;
  /** CompetitionLevel|xs:string|Low,Medium,High */
  Competition?: string;
  /** xs:string */
  Keyword?: string;
  /** MonthlySearchCounts */
  MonthlySearchCounts?: KeywordIds;
  /** xs:double */
  Relevance?: string;
  /** SourceType|xs:string|Unknown,Seed,SuggestionFromKeyword,SuggestionFromUrl,SuggestionFromCategory */
  Source?: string;
  /** xs:double */
  SuggestedBid?: string;
}
