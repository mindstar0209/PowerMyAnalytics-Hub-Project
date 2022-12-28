import {KeywordIds} from './KeywordIds';
import {SearchParameters} from './SearchParameters';
import {ReturnAdditionalFields} from './ReturnAdditionalFields';

/** GetAuctionInsightDataRequest */
export interface GetAuctionInsightDataRequest {
  /** EntityType|xs:string|Account,Campaign,AdGroup,Keyword */
  EntityType?: string;
  /** EntityIds */
  EntityIds?: KeywordIds;
  /** SearchParameters */
  SearchParameters?: SearchParameters;
  /** ReturnAdditionalFields */
  ReturnAdditionalFields?: ReturnAdditionalFields;
}
