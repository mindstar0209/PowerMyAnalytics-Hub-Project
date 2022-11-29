import {SearchCountsByAttributes} from './SearchCountsByAttributes';

/**
 * KeywordSearchCount
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordSearchCount {
  /** xs:string */
  Keyword?: string;
  /** SearchCountsByAttributes */
  SearchCountsByAttributes?: SearchCountsByAttributes;
}
