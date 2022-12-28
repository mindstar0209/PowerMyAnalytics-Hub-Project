import {BusinessAddress} from './BusinessAddress';

/**
 * Customer
 * @targetNSAlias `q6`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface Customer {
  /** CustomerFinancialStatus|xs:string|ProposalsOnly,PendingCreditCheck,ClearFinancialStatus,SoldToOnly,CreditHold,CreditWarning */
  CustomerFinancialStatus?: string;
  /** xs:long */
  Id?: string;
  /** Industry|xs:string|NA,AgencySalesHouse,Automotive,ConsumerPackagedGoods,Education,Entertainment,FinancialServices,FoodServices,Gaming,GovernmentNonprofitPolitical,Healthcare,Internal,PublishingAndWebMedia,RealEstate,Retail,Services,Technology,Telecommunications,TravelHospitality,Other,Pharmaceuticals */
  Industry?: string;
  /** xs:long */
  LastModifiedByUserId?: string;
  /** xs:dateTime */
  LastModifiedTime?: string;
  /** xs:string */
  MarketCountry?: string;
  /** q4:ArrayOfKeyValuePairOfstringstring */
  ForwardCompatibilityMap?: string;
  /** LanguageType|xs:string|Danish,Dutch,English,Finnish,French,German,Italian,Japanese,Norwegian,Portuguese,Swedish,Spanish,Arabic,Hebrew,Korean,Russian,TraditionalChinese,SimplifiedChinese */
  MarketLanguage?: string;
  /** xs:string */
  Name?: string;
  /** ServiceLevel|xs:string|SelfServe,SelfServeTrusted,Premium,Internal,Select */
  ServiceLevel?: string;
  /** CustomerLifeCycleStatus|xs:string|Active,Inactive */
  CustomerLifeCycleStatus?: string;
  /** xs:base64Binary */
  TimeStamp?: string;
  /** xs:string */
  Number?: string;
  /** CustomerAddress */
  CustomerAddress?: BusinessAddress;
}
