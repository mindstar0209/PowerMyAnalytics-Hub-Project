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

  it('should get the correct queries', async () => {
    const queries = report.queries({
      clients: [
        {
          id: '123',
        },
        {
          id: '456',
        },
      ],
    } as any);

    expect(queries).toEqual([{client_id: '123'}, {client_id: '456'}]);
  });
});
