import {LinkedAgencies} from './LinkedAgencies';
import {BusinessAddress} from './BusinessAddress';
import {TaxCertificate} from './TaxCertificate';

/**
 * Account
 * @targetNSAlias `q4`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface Account {
  /** xs:long */
  BillToCustomerId?: string;
  /** CurrencyCode|xs:string|AED,ALL,AMD,ARS,AUD,AZM,BGL,BHD,BND,BOB,BRL,BYB,BZD,CAD,CHF,CLP,CNY,COP,CRC,CZK,DOP,DKK,DZD,EEK,EGP,EUR,GBP,GEL,GTQ,HKD,HNL,HRK,HUF,IDR,ILS,INR,IQD,IRR,ISK,JMD,JOD,JPY,KES,KGS,KRW,KWD,KZT,LBP,LTL,LVL,LYD,MAD,MKD,MOP,MNT,MVR,MXN,MYR,NIO,NOK,NZD,OMR,PAB,PEN,PHP,PKR,PLN,PYG,QAR,ROL,RUR,SAR,SEK,SGD,SIT,SKK,SYP,THB,TND,TRY,TTD,TWD,UAH,USD,UYU,UZS,VEF,YER,VND,YUN,ZAR,ZWD,NGN */
  CurrencyCode?: string;
  /** AccountFinancialStatus|xs:string|Proposed,PendingCreditCheck,ClearFinancialStatus,SoldToOnly,CreditWarning,Hold,WriteOff,TaxOnHold,UserHold */
  AccountFinancialStatus?: string;
  /** xs:long */
  Id?: string;
  /** LanguageType|xs:string|Danish,Dutch,English,Finnish,French,German,Italian,Japanese,Norwegian,Portuguese,Swedish,Spanish,Arabic,Hebrew,Korean,Russian,TraditionalChinese,SimplifiedChinese */
  Language?: string;
  /** xs:long */
  LastModifiedByUserId?: string;
  /** xs:dateTime */
  LastModifiedTime?: string;
  /** xs:string */
  Name?: string;
  /** xs:string */
  Number?: string;
  /** xs:long */
  ParentCustomerId?: string;
  /** xs:long */
  PaymentMethodId?: string;
  /** PaymentMethodType|xs:string|CreditCard,Invoice,Check,ElectronicFundsTransfer,PayPal,ELV,OfflinePaymentMethod,VBA,Boleto */
  PaymentMethodType?: string;
  /** xs:long */
  PrimaryUserId?: string;
  /** AccountLifeCycleStatus|xs:string|Draft,Active,Inactive,Pause,Pending,Suspended */
  AccountLifeCycleStatus?: string;
  /** xs:base64Binary */
  TimeStamp?: string;
  /** TimeZoneType|xs:string|AbuDhabiMuscat,Adelaide,Alaska,AlmatyNovosibirsk,AmsterdamBerlinBernRomeStockholmVienna,Arizona,AstanaDhaka,AthensBuckarestIstanbul,AtlanticTimeCanada,AucklandWellington,Azores,Baghdad,BakuTbilisiYerevan,BangkokHanoiJakarta,BeijingChongqingHongKongUrumqi,BelgradeBratislavaBudapestLjubljanaPrague,BogotaLimaQuito,Brasilia,Brisbane,BrusselsCopenhagenMadridParis,Bucharest,BuenosAiresGeorgetown,Cairo,CanberraMelbourneSydney,CapeVerdeIsland,CaracasLaPaz,CasablancaMonrovia,CentralAmerica,CentralTimeUSCanada,ChennaiKolkataMumbaiNewDelhi,ChihuahuaLaPazMazatlan,Darwin,EasternTimeUSCanada,Ekaterinburg,FijiKamchatkaMarshallIsland,Greenland,GreenwichMeanTimeDublinEdinburghLisbonLondon,GuadalajaraMexicoCityMonterrey,GuamPortMoresby,HararePretoria,Hawaii,HelsinkiKyivRigaSofiaTallinnVilnius,Hobart,IndianaEast,InternationalDateLineWest,IrkutskUlaanBataar,IslamabadKarachiTashkent,Jerusalem,Kabul,Kathmandu,Krasnoyarsk,KualaLumpurSingapore,KuwaitRiyadh,SolomonIslandNewCaledonia,MidAtlantic,MidwayIslandAndSamoa,MoscowStPetersburgVolgograd,MountainTimeUSCanada,Nairobi,Newfoundland,Nukualofa,OsakaSapporoTokyo,PacificTimeUSCanadaTijuana,Perth,Rangoon,Santiago,SarajevoSkopjeWarsawZagreb,Saskatchewan,Seoul,SriJayawardenepura,Taipei,Tehran,Vladivostok,WestCentralAfrica,Yakutsk */
  TimeZone?: string;
  /** xs:unsignedByte */
  PauseReason?: string;
  /** q1:ArrayOfKeyValuePairOfstringstring */
  ForwardCompatibilityMap?: string;
  /** LinkedAgencies */
  LinkedAgencies?: LinkedAgencies;
  /** xs:long */
  SalesHouseCustomerId?: string;
  /** q2:ArrayOfKeyValuePairOfstringstring */
  TaxInformation?: string;
  /** xs:long */
  BackUpPaymentInstrumentId?: string;
  /** xs:decimal */
  BillingThresholdAmount?: string;
  /** BusinessAddress */
  BusinessAddress?: BusinessAddress;
  /** AutoTagType|xs:string|Inactive,Preserve,Replace */
  AutoTagType?: string;
  /** xs:long */
  SoldToPaymentInstrumentId?: string;
  /** TaxCertificate */
  TaxCertificate?: TaxCertificate;
  /** xs:string */
  AccountMode?: string;
}
