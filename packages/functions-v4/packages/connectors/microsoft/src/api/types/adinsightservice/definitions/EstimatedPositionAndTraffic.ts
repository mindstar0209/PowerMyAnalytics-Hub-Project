/**
 * EstimatedPositionAndTraffic
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface EstimatedPositionAndTraffic {
  /** MatchType|xs:string|Exact,Phrase,Broad,Aggregate */
  MatchType?: string;
  /** xs:double */
  MinClicksPerWeek?: string;
  /** xs:double */
  MaxClicksPerWeek?: string;
  /** xs:double */
  AverageCPC?: string;
  /** xs:long */
  MinImpressionsPerWeek?: string;
  /** xs:long */
  MaxImpressionsPerWeek?: string;
  /** xs:double */
  CTR?: string;
  /** xs:double */
  MinTotalCostPerWeek?: string;
  /** xs:double */
  MaxTotalCostPerWeek?: string;
  /** CurrencyCode|xs:string|AED,ALL,AMD,ARS,AUD,AZM,BGL,BHD,BND,BOB,BRL,BYB,BZD,CAD,CHF,CLP,CNY,COP,CRC,CZK,DOP,DKK,DZD,EEK,EGP,EUR,GBP,GEL,GTQ,HKD,HNL,HRK,HUF,IDR,ILS,INR,IQD,IRR,ISK,JMD,JOD,JPY,KES,KGS,KRW,KWD,KZT,LBP,LTL,LVL,LYD,MAD,MKD,MOP,MNT,MVR,MXN,MYR,NIO,NOK,NZD,OMR,PAB,PEN,PHP,PKR,PLN,PYG,QAR,ROL,RUR,SAR,SEK,SGD,SIT,SKK,SYP,THB,TND,TRY,TTD,TWD,UAH,USD,UYU,UZS,VEF,YER,VND,YUN,ZAR,ZWD */
  CurrencyCode?: string;
  /** xs:double */
  EstimatedAdPosition?: string;
}
