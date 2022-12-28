import {Keywords} from './Keywords';
import {KeywordIds} from './KeywordIds';

/** GetEstimatedBidByKeywordsRequest */
export interface GetEstimatedBidByKeywordsRequest {
  /** Keywords */
  Keywords?: Keywords;
  /** TargetAdPosition|xs:string|MainLine1,MainLine,FirstPage */
  TargetPositionForAds?: string;
  /** xs:string */
  Language?: string;
  /** LocationIds */
  LocationIds?: KeywordIds;
  /** CurrencyCode|xs:string|AED,ALL,AMD,ARS,AUD,AZM,BGL,BHD,BND,BOB,BRL,BYB,BZD,CAD,CHF,CLP,CNY,COP,CRC,CZK,DOP,DKK,DZD,EEK,EGP,EUR,GBP,GEL,GTQ,HKD,HNL,HRK,HUF,IDR,ILS,INR,IQD,IRR,ISK,JMD,JOD,JPY,KES,KGS,KRW,KWD,KZT,LBP,LTL,LVL,LYD,MAD,MKD,MOP,MNT,MVR,MXN,MYR,NIO,NOK,NZD,OMR,PAB,PEN,PHP,PKR,PLN,PYG,QAR,ROL,RUR,SAR,SEK,SGD,SIT,SKK,SYP,THB,TND,TRY,TTD,TWD,UAH,USD,UYU,UZS,VEF,YER,VND,YUN,ZAR,ZWD */
  CurrencyCode?: string;
  /** xs:long */
  CampaignId?: string;
  /** xs:long */
  AdGroupId?: string;
  /** xs:string */
  EntityLevelBid?: string;
}
