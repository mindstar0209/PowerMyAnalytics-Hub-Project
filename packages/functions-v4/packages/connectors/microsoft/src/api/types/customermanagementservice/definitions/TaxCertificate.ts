/**
 * TaxCertificate
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface TaxCertificate {
  /** xs:string */
  TaxCertificateBlobContainerName?: string;
  /** q3:ArrayOfKeyValuePairOfstringbase64Binary */
  TaxCertificates?: string;
  /** TaxCertificateStatus|xs:string|Valid,Invalid,Pending */
  Status?: string;
}
