import {SnapchatStatsCountryReport} from './stats_country.report';

describe('SnapchatStatsCountryReport', () => {
  let report: SnapchatStatsCountryReport;

  beforeEach(() => {
    report = new SnapchatStatsCountryReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
