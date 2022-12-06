/**
 * OrderBy
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface OrderBy {
  /** OrderByField|xs:string|Id,Name,Number,LifeCycleStatus,CouponClassName,CouponStartDate */
  Field?: string;
  /** SortOrder|xs:string|Ascending,Descending */
  Order?: string;
}
