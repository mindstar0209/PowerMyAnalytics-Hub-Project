import {BingAdsReport} from './ads.report';

describe('BingAdsReport', () => {
  let report: BingAdsReport;

  beforeEach(() => {
    report = new BingAdsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
