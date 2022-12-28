import {MatchTypes} from './MatchTypes';

/**
 * KeywordAndMatchType
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordAndMatchType {
  /** xs:string */
  KeywordText?: string;
  /** MatchTypes */
  MatchTypes?: MatchTypes;
}
