import {BingAdsDimensionsReport} from './ads_dimensions.report';

describe('BingAdsDimensionsReport', () => {
  let report: BingAdsDimensionsReport;

  beforeEach(() => {
    report = new BingAdsDimensionsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
