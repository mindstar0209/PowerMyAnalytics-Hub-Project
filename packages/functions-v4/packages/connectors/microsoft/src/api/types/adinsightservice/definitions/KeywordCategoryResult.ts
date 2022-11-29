import {KeywordCategories} from './KeywordCategories';

/**
 * KeywordCategoryResult
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordCategoryResult {
  /** xs:string */
  Keyword?: string;
  /** KeywordCategories */
  KeywordCategories?: KeywordCategories;
}
