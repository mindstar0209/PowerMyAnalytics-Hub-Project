import {describe} from 'node:test';
import {BaseCampaignMonitorReport} from './_base.report';

class MockBaseCampaignMonitorReport extends BaseCampaignMonitorReport {
  type = 'mock';
  readonly groupKeys: string[] = [];
}

describe('Base Dimensions Report', () => {
  let report: BaseCampaignMonitorReport;

  beforeEach(() => {
    report = new MockBaseCampaignMonitorReport();
  });

  it('should create', () => {
    expect(report).toBeDefined();
  });
});
