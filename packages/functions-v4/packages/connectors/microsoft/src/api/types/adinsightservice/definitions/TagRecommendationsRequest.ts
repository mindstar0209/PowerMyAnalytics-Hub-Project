import {RecommendationsInfo} from './RecommendationsInfo';

/** TagRecommendationsRequest */
export interface TagRecommendationsRequest {
  /** xs:string */
  RecommendationType?: string;
  /** RecommendationsInfo */
  RecommendationsInfo?: RecommendationsInfo;
  /** xs:string */
  Lable?: string;
}
