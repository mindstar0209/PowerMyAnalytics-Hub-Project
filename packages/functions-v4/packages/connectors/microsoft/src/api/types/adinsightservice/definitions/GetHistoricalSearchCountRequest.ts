import {Keywords1} from './Keywords1';
import {StartDate} from './StartDate';

/** GetHistoricalSearchCountRequest */
export interface GetHistoricalSearchCountRequest {
  /** Keywords */
  Keywords?: Keywords1;
  /** xs:string */
  Language?: string;
  /** PublisherCountries */
  PublisherCountries?: Keywords1;
  /** StartDate */
  StartDate?: StartDate;
  /** EndDate */
  EndDate?: StartDate;
  /** xs:string */
  TimePeriodRollup?: string;
  /** Devices */
  Devices?: Keywords1;
}
