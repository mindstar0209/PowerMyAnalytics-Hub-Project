import {PinterestAdsAdsReport} from './ads.report';

describe('PinterestAdsAdsReport', () => {
  let report: PinterestAdsAdsReport;

  beforeEach(() => {
    report = new PinterestAdsAdsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
