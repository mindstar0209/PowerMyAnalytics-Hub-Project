/**
 * Predicate
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface Predicate {
  /** xs:string */
  Field?: string;
  /** PredicateOperator|xs:string|Equals,NotEquals,Contains,In,GreaterThanEquals,LessThanEquals,StartsWith,NotContains */
  Operator?: string;
  /** xs:string */
  Value?: string;
}
