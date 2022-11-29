import {BingDimensionsReport} from './_dimensions.report';

class MockBingDimensionsReport extends BingDimensionsReport {
  type = 'mock';

  reportType = 'Mock';
  requiredFields = ['Clicks'];
  supportedFields = ['Clicks', 'Impressions'];
}

describe('BingDimensionsReport', () => {
  let report: BingDimensionsReport;

  beforeEach(() => {
    report = new MockBingDimensionsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should remove clicks from response', async () => {
    const datum = {Clicks: 123, Whatever: 456};
    const fixed = report.buildDatum(datum);
    expect(fixed).toEqual({Whatever: 456});
  });
});
