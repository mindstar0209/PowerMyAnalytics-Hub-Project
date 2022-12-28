import {ContactInfo} from './ContactInfo';
import {Name} from './Name';

/**
 * User
 * @targetNSAlias `q14`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface User {
  /** ContactInfo */
  ContactInfo?: ContactInfo;
  /** xs:long */
  CustomerId?: string;
  /** xs:long */
  Id?: string;
  /** xs:string */
  JobTitle?: string;
  /** xs:long */
  LastModifiedByUserId?: string;
  /** xs:dateTime */
  LastModifiedTime?: string;
  /** LCID|xs:string|ArabicSaudiArabia,ArabicAlgeria,ArabicBahrain,ArabicEgypt,ArabicIraq,ArabicJordan,ArabicKuwait,ArabicLebanon,ArabicLibya,ArabicMorocco,ArabicOman,ArabicQatar,ArabicTunisia,ArabicUnitedArabEmirates,ArabicYemen,ChineseTaiwan,DanishDenmark,GermanGermany,EnglishUS,SpanishSpain,FinnishFinland,FrenchFrance,HebrewIsrael,ItalianItaly,JapaneseJapan,KoreanKorea,DutchNetherlands,NorwegianNorway,PortugueseBrazil,RussianRussia,SwedishSweden,EnglishThailand,EnglishIndonesia,EnglishVietnam,GermanSwitzerland,EnglishUK,SpanishMexico,ChineseHongKong,GermanAustria,EnglishAustralia,FrenchCanada,EnglishCanada,EnglishNewZealand,EnglishIreland,SpanishVenezuela,SpanishColombia,SpanishPeru,SpanishArgentina,EnglishPhilippines,SpanishChile,EnglishIndia,EnglishMalaysia,EnglishSingapore */
  Lcid?: string;
  /** Name */
  Name?: Name;
  /** xs:string */
  Password?: string;
  /** xs:string */
  SecretAnswer?: string;
  /** SecretQuestion|xs:string|None,FavoritePetsName,FavoriteMovie,Anniversary,FatherMiddleName,SpouseMiddleName,FirstChildMiddleName,HighSchoolName,FavoriteTeacherName,FavoriteSportsTeam */
  SecretQuestion?: string;
  /** UserLifeCycleStatus|xs:string|Pending,Active,Inactive,Deleted */
  UserLifeCycleStatus?: string;
  /** xs:base64Binary */
  TimeStamp?: string;
  /** xs:string */
  UserName?: string;
  /** q6:ArrayOfKeyValuePairOfstringstring */
  ForwardCompatibilityMap?: string;
}
