import {PinterestAdsAdGroupsReport} from './ad_groups.report';

describe('PinterestAdsAdGroupsReport', () => {
  let report: PinterestAdsAdGroupsReport;

  beforeEach(() => {
    report = new PinterestAdsAdGroupsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
