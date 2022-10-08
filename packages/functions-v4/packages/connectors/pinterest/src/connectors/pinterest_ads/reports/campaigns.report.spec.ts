import {PinterestAdsCampaignsReport} from './campaigns.report';

describe('PinterestAdsCampaignsReport', () => {
  let report: PinterestAdsCampaignsReport;

  beforeEach(() => {
    report = new PinterestAdsCampaignsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
