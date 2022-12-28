/**
 * UserInvitation
 * @targetNSAlias `q10`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Entities`
 */
export interface UserInvitation {
  /** xs:long */
  Id?: string;
  /** xs:string */
  FirstName?: string;
  /** xs:string */
  LastName?: string;
  /** xs:string */
  Email?: string;
  /** xs:long */
  CustomerId?: string;
  /** xs:int */
  RoleId?: string;
  /** q5:ArrayOflong */
  AccountIds?: string;
  /** xs:dateTime */
  ExpirationDate?: string;
  /** LCID|xs:string|ArabicSaudiArabia,ArabicAlgeria,ArabicBahrain,ArabicEgypt,ArabicIraq,ArabicJordan,ArabicKuwait,ArabicLebanon,ArabicLibya,ArabicMorocco,ArabicOman,ArabicQatar,ArabicTunisia,ArabicUnitedArabEmirates,ArabicYemen,ChineseTaiwan,DanishDenmark,GermanGermany,EnglishUS,SpanishSpain,FinnishFinland,FrenchFrance,HebrewIsrael,ItalianItaly,JapaneseJapan,KoreanKorea,DutchNetherlands,NorwegianNorway,PortugueseBrazil,RussianRussia,SwedishSweden,EnglishThailand,EnglishIndonesia,EnglishVietnam,GermanSwitzerland,EnglishUK,SpanishMexico,ChineseHongKong,GermanAustria,EnglishAustralia,FrenchCanada,EnglishCanada,EnglishNewZealand,EnglishIreland,SpanishVenezuela,SpanishColombia,SpanishPeru,SpanishArgentina,EnglishPhilippines,SpanishChile,EnglishIndia,EnglishMalaysia,EnglishSingapore */
  Lcid?: string;
}
