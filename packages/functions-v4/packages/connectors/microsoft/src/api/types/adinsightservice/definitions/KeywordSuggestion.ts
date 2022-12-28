import {Keywords2} from './Keywords2';

/**
 * KeywordSuggestion
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordSuggestion {
  /** xs:string */
  Keyword?: string;
  /** SuggestionsAndConfidence */
  SuggestionsAndConfidence?: Keywords2;
}
