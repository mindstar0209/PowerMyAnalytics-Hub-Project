import {TaboolaBaseSummaryBreakdownReport} from './_base.taboola.summary.breakdown.report';

export class TaboolaSummaryAudienceReport extends TaboolaBaseSummaryBreakdownReport {
  type = 'summary_audience';
  taboolaType = 'user_segment_breakdown';

  buildDatum(datum: any): any {
    return;
  }
}
