/**
 * AccountInfo
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface AccountInfo {
  /** xs:long */
  Id?: string;
  /** xs:string */
  Name?: string;
  /** xs:string */
  Number?: string;
  /** AccountLifeCycleStatus|xs:string|Draft,Active,Inactive,Pause,Pending,Suspended */
  AccountLifeCycleStatus?: string;
  /** xs:unsignedByte */
  PauseReason?: string;
}
