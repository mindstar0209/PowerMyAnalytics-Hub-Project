import {CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';
import {describe} from 'node:test';

class MockCampaignMonitorBaseDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'mock';
}

describe('Base Dimensions Report', () => {
  let report: CampaignMonitorBaseDimensionsReport;

  beforeEach(() => {
    report = new MockCampaignMonitorBaseDimensionsReport();
  });

  it('should create', () => {
    expect(report).toBeDefined();
  });
});
