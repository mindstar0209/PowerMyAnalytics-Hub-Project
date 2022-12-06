import {AdGroupEstimators} from './AdGroupEstimators';
import {Criteria} from './Criteria';
import {NegativeKeywords} from './NegativeKeywords';

/**
 * CampaignEstimator
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface CampaignEstimator {
  /** AdGroupEstimators */
  AdGroupEstimators?: AdGroupEstimators;
  /** xs:long */
  CampaignId?: string;
  /** Criteria */
  Criteria?: Criteria;
  /** xs:double */
  DailyBudget?: string;
  /** NegativeKeywords */
  NegativeKeywords?: NegativeKeywords;
}
