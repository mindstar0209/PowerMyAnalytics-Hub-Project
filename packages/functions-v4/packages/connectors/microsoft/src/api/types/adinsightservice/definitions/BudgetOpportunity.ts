import {BudgetPoints} from './BudgetPoints';

/**
 * BudgetOpportunity
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface BudgetOpportunity {
  /** xs:string */
  OpportunityKey?: string;
  /** BudgetPoints */
  BudgetPoints?: BudgetPoints;
  /** BudgetLimitType|xs:string|DailyBudgetStandard,DailyBudgetAccelerated */
  BudgetType?: string;
  /** xs:long */
  CampaignId?: string;
  /** xs:double */
  CurrentBudget?: string;
  /** xs:double */
  IncreaseInClicks?: string;
  /** xs:long */
  IncreaseInImpressions?: string;
  /** xs:int */
  PercentageIncreaseInClicks?: string;
  /** xs:int */
  PercentageIncreaseInImpressions?: string;
  /** xs:double */
  RecommendedBudget?: string;
}
