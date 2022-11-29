import {KeywordIds} from './KeywordIds';

/** GetEstimatedBidByKeywordIdsRequest */
export interface GetEstimatedBidByKeywordIdsRequest {
  /** KeywordIds */
  KeywordIds?: KeywordIds;
  /** TargetAdPosition|xs:string|MainLine1,MainLine,FirstPage */
  TargetPositionForAds?: string;
}
