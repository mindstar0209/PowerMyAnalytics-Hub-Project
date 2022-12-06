/**
 * CustomerRole
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface CustomerRole {
  /** xs:int */
  RoleId?: string;
  /** xs:long */
  CustomerId?: string;
  /** q7:ArrayOflong */
  AccountIds?: string;
  /** q8:ArrayOflong */
  LinkedAccountIds?: string;
  /** xs:string */
  CustomerLinkPermission?: string;
}
