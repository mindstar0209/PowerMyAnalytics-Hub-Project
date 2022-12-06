/**
 * ReportRequest
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Reporting/v13`
 */
export interface ReportRequest {
  /** xs:boolean */
  ExcludeColumnHeaders?: string;
  /** xs:boolean */
  ExcludeReportFooter?: string;
  /** xs:boolean */
  ExcludeReportHeader?: string;
  /** ReportFormat|xs:string|Csv,Tsv,Xml */
  Format?: string;
  /** xs:string */
  FormatVersion?: string;
  /** xs:string */
  ReportName?: string;
  /** xs:boolean */
  ReturnOnlyCompleteData?: string;
}
