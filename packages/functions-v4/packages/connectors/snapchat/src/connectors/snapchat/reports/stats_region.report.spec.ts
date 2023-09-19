import {SnapchatStatsRegionReport} from './stats_region.report';

describe('SnapchatStatsRegionReport', () => {
  let report: SnapchatStatsRegionReport;

  beforeEach(() => {
    report = new SnapchatStatsRegionReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
