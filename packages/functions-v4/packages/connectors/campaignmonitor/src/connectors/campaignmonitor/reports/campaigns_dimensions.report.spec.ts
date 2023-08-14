import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {
  CampaignMonitorCampaignsDimensionsReport,
  CampaignMonitorCampaignsDimensionsReportConfig,
} from './campaigns_dimensions.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';

describe('CampaignMonitorCampaignsDimensionsReport', () => {
  const account = {
    id: 'testy-tester@testercloud-com',
    email: 'testy.tester@testercloud.com',
    name: 'Testy Tester',
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
        currency: 'USD',
        name: 'Testy Tester',
        campaigns: ['96d68d840eca9cd845d55a6c78e72873'],
      },
      {
        id: '654fdg65fd46g54f6d56f54g6d5f46gd',
        currency: 'USD',
        name: 'Testy Mctester',
        campaigns: ['gdf654d65fg46fd546fgd54fgd65fd4'],
      },
    ],
  } as CampaignMonitorAccount;

  let report: CampaignMonitorCampaignsDimensionsReport;
  let dateRange: DateRange;
  let config: CampaignMonitorCampaignsDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorCampaignsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {page: 1, type: 'campaigns_dimensions', client_id: '6a15598527185158b2690e852073291a'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'campaignsDimensionsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {client_id: '6a15598527185158b2690e852073291a'},
      {client_id: '654fdg65fd46g54f6d56f54g6d5f46gd'},
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockCampaignMonitorAPI {
      async getListCampaignsJourneys(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'getListCampaignsJourneys');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CampaignMonitorConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new CampaignMonitorCampaignsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'undefined',
    {
      type: 'campaigns_dimensions',
      client_id: '6a15598527185158b2690e852073291a',
    }
  );

  it('should get campaignsDimensionsReport', async () => {
    setupMockReport(() => new DataResponse(data));

    const res: DataResponse = await report.report(account, dateRange, config);

    expect(res.data[0].campaign_id).toBe('ff4027240fbc69c8d129ada5cece7bd7');
    expect(res.data[0].campaign_name).toBe('My First Campaign');
    expect(res.data[0].sent_date).toBe('2020-04-20 15:32:00');
    expect(res.data[0].subject).toBe('My First Campaign');
    expect(res.data[0].WebVersionURL).toBe('http://createsend.com/t/t-36B64ACD135708B02540EF23F30FEDED');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      '6a15598527185158b2690e852073291a',
      'campaigns',
      expect.objectContaining({page: 1000})
    );
    expect(res).toEqual(new DataResponse([], extras));
  });
});
