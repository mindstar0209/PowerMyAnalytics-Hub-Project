import {BusinessAddress} from './BusinessAddress';

/**
 * ContactInfo
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface ContactInfo {
  /** Address */
  Address?: BusinessAddress;
  /** xs:boolean */
  ContactByPhone?: string;
  /** xs:boolean */
  ContactByPostalMail?: string;
  /** xs:string */
  Email?: string;
  /** EmailFormat|xs:string|Html,Text */
  EmailFormat?: string;
  /** xs:string */
  Fax?: string;
  /** xs:string */
  HomePhone?: string;
  /** xs:long */
  Id?: string;
  /** xs:string */
  Mobile?: string;
  /** xs:string */
  Phone1?: string;
  /** xs:string */
  Phone2?: string;
}
