/**
 * BudgetPoint
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface BudgetPoint {
  /** xs:double */
  BudgetAmount?: string;
  /** BudgetPointType|xs:string|Current,Suggested,Maximum,Other */
  BudgetPointType?: string;
  /** xs:double */
  EstimatedWeeklyClicks?: string;
  /** xs:double */
  EstimatedWeeklyCost?: string;
  /** xs:double */
  EstimatedWeeklyImpressions?: string;
}
