import {AggregatedKpi} from './AggregatedKpi';

/**
 * SegmentedKpis
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface SegmentedKpis {
  /** AuctionInsightKpi[] */
  AuctionInsightKpi?: Array<AggregatedKpi>;
}
