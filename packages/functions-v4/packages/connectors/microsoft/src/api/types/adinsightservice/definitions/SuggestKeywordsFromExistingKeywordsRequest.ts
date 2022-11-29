import {Keywords1} from './Keywords1';

/** SuggestKeywordsFromExistingKeywordsRequest */
export interface SuggestKeywordsFromExistingKeywordsRequest {
  /** Keywords */
  Keywords?: Keywords1;
  /** xs:string */
  Language?: string;
  /** PublisherCountries */
  PublisherCountries?: Keywords1;
  /** xs:int */
  MaxSuggestionsPerKeyword?: string;
  /** xs:int */
  SuggestionType?: string;
  /** xs:boolean */
  RemoveDuplicates?: string;
  /** xs:boolean */
  ExcludeBrand?: string;
  /** xs:long */
  AdGroupId?: string;
  /** xs:long */
  CampaignId?: string;
}
