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

  it('should throw bad request if client not found', async () => {
    const badAccount = {
      id: 'testy-tester@testercloud-com',
      email: '',
      name: '',
      clients: ['123456789', '987654321'],
    } as any;
    expect(() => report.validateClients(badAccount, {client_id: '111111111', type: 'mock'})).rejects.toThrow(
      'Client not found'
    );
  });
});
