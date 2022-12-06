import {StartDate} from './StartDate';

/**
 * HistoricalSearchCountPeriodic
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface HistoricalSearchCountPeriodic {
  /** xs:long */
  SearchCount?: string;
  /** DayMonthAndYear */
  DayMonthAndYear?: StartDate;
}
