import {OpportunityType1} from './OpportunityType1';

/** GetKeywordOpportunitiesRequest */
export interface GetKeywordOpportunitiesRequest {
  /** xs:long */
  AdGroupId?: string;
  /** xs:long */
  CampaignId?: string;
  /** OpportunityType */
  OpportunityType?: OpportunityType1;
}
