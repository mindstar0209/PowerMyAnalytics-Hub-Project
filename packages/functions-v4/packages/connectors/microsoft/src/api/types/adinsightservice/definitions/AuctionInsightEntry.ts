import {AggregatedKpi} from './AggregatedKpi';
import {SegmentedKpis} from './SegmentedKpis';

/**
 * AuctionInsightEntry
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface AuctionInsightEntry {
  /** xs:string */
  DisplayDomain?: string;
  /** AggregatedKpi */
  AggregatedKpi?: AggregatedKpi;
  /** SegmentedKpis */
  SegmentedKpis?: SegmentedKpis;
}
