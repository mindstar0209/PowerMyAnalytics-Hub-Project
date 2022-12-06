/**
 * ClientLink
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface ClientLink {
  /** xs:string */
  Type?: string;
  /** xs:long */
  ClientEntityId?: string;
  /** xs:string */
  ClientEntityNumber?: string;
  /** xs:string */
  ClientEntityName?: string;
  /** xs:long */
  ManagingCustomerId?: string;
  /** xs:string */
  ManagingCustomerNumber?: string;
  /** xs:string */
  ManagingCustomerName?: string;
  /** xs:string */
  Note?: string;
  /** xs:string */
  Name?: string;
  /** xs:string */
  InviterEmail?: string;
  /** xs:string */
  InviterName?: string;
  /** xs:string */
  InviterPhone?: string;
  /** xs:boolean */
  IsBillToClient?: string;
  /** xs:dateTime */
  StartDate?: string;
  /** ClientLinkStatus|xs:string|LinkPending,LinkCanceled,LinkExpired,LinkAccepted,LinkDeclined,LinkInProgress,Active,LinkFailed,UnlinkRequested,UnlinkPending,UnlinkCanceled,UnlinkInProgress,Inactive,UnlinkFailed */
  Status?: string;
  /** xs:boolean */
  SuppressNotification?: string;
  /** xs:dateTime */
  LastModifiedDateTime?: string;
  /** xs:long */
  LastModifiedByUserId?: string;
  /** xs:base64Binary */
  Timestamp?: string;
  /** q10:ArrayOfKeyValuePairOfstringstring */
  ForwardCompatibilityMap?: string;
  /** xs:string */
  CustomerLinkPermission?: string;
}
