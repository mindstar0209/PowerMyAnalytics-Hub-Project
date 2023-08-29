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

  fit('should get the correct queries', async () => {
    const queries = report.queries({
      clients: [
        {
          id: '6a15598527185158b2690e852073291a',
        },
        {
          id: '654fdg65fd46g54f6d56f54g6d5f46gd',
        },
      ],
    } as any);

    expect(queries).toEqual([
      {client_id: '6a15598527185158b2690e852073291a'},
      {client_id: '654fdg65fd46g54f6d56f54g6d5f46gd'},
    ]);
  });
});
