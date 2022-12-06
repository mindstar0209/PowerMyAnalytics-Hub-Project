/**
 * ReportRequestStatus
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Reporting/v13`
 */
export interface ReportRequestStatus {
  /** xs:string */
  ReportDownloadUrl?: string;
  /** ReportRequestStatusType|xs:string|Error,Success,Pending */
  Status?: string;
}
