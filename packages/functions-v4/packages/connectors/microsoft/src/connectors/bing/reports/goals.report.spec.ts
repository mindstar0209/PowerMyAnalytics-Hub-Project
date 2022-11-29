import {BingGoalsReport} from './goals.report';

describe('BingGoalsReport', () => {
  let report: BingGoalsReport;

  beforeEach(() => {
    report = new BingGoalsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should fix names to deprecated names (V13 to V12 names)', async () => {
    const datum = {AllConversions: 123, AllRevenue: 456};
    const fixed = report.buildDatum(datum);
    expect(fixed).toEqual({Conversions: 123, Revenue: 456});
  });
});
