import {Keywords1} from './Keywords1';
import {MatchTypes} from './MatchTypes';

/** GetHistoricalKeywordPerformanceRequest */
export interface GetHistoricalKeywordPerformanceRequest {
  /** Keywords */
  Keywords?: Keywords1;
  /** TimeInterval|xs:string|LastMonth,LastWeek,LastDay */
  TimeInterval?: string;
  /** AdPosition|xs:string|All,MainLine1,MainLine2,MainLine3,MainLine4,FirstPage1,FirstPage2,FirstPage3,FirstPage4,FirstPage5,FirstPage6,FirstPage7,FirstPage8,FirstPage9,FirstPage10,Aggregate */
  TargetAdPosition?: string;
  /** MatchTypes */
  MatchTypes?: MatchTypes;
  /** xs:string */
  Language?: string;
  /** PublisherCountries */
  PublisherCountries?: Keywords1;
  /** Devices */
  Devices?: Keywords1;
}
