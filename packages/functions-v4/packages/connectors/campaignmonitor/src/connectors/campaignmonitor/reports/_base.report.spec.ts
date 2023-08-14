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

  it('should have today set', () => {
    expect(report.today).toBeDefined();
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
