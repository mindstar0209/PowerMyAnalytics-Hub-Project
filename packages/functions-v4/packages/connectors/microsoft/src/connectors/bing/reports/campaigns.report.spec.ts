import {BingCampaignsReport} from './campaigns.report';

describe('BingCampaignsReport', () => {
  let report: BingCampaignsReport;

  beforeEach(() => {
    report = new BingCampaignsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
