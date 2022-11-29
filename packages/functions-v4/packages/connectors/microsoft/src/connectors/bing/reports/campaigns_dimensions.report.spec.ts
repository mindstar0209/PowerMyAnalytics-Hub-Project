import {BingCampaignsDimensionsReport} from './campaigns_dimensions.report';

describe('BingCampaignsDimensionsReport', () => {
  let report: BingCampaignsDimensionsReport;

  beforeEach(() => {
    report = new BingCampaignsDimensionsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
