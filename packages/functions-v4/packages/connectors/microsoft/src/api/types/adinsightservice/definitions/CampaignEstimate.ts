import {AdGroupEstimates} from './AdGroupEstimates';

/**
 * CampaignEstimate
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface CampaignEstimate {
  /** AdGroupEstimates */
  AdGroupEstimates?: AdGroupEstimates;
  /** xs:long */
  CampaignId?: string;
}
