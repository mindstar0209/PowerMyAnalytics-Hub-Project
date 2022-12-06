import {OpportunityType} from './OpportunityType';

/** GetBidOpportunitiesRequest */
export interface GetBidOpportunitiesRequest {
  /** xs:long */
  AdGroupId?: string;
  /** xs:long */
  CampaignId?: string;
  /** OpportunityType */
  OpportunityType?: OpportunityType;
}
