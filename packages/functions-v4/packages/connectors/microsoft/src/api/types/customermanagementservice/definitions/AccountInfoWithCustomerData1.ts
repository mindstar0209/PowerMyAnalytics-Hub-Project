/**
 * AccountInfoWithCustomerData
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface AccountInfoWithCustomerData1 {
  /** xs:long */
  CustomerId?: string;
  /** xs:string */
  CustomerName?: string;
  /** xs:long */
  AccountId?: string;
  /** xs:string */
  AccountName?: string;
  /** xs:string */
  AccountNumber?: string;
  /** AccountLifeCycleStatus|xs:string|Draft,Active,Inactive,Pause,Pending,Suspended */
  AccountLifeCycleStatus?: string;
  /** xs:unsignedByte */
  PauseReason?: string;
  /** xs:string */
  AccountMode?: string;
}
