import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {
  CampaignMonitorListsDimensionsReport,
  CampaignMonitorListsDimensionsReportConfig,
} from './lists_dimensions.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';

describe('CampaignMonitorListsDimensionsReport', () => {
  const account = {
    id: 'testy-tester@testercloud-com',
    email: 'testy.tester@testercloud.com',
    name: 'Testy Tester',
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
        currency: 'USD',
        name: 'Testy Tester',
        lists: ['96d68d840eca9cd845d55a6c78e72873', 'gdf654d65fg46fd546fgd54fgd65fd4'],
      },
    ],
  } as CampaignMonitorAccount;

  let report: CampaignMonitorListsDimensionsReport;
  let dateRange: DateRange;
  let config: CampaignMonitorListsDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorListsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {
      type: 'lists_dimensions',
      client_id: '6a15598527185158b2690e852073291a',
      list_id: '96d68d840eca9cd845d55a6c78e72873',
    };
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'listsDimensionsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {client_id: '6a15598527185158b2690e852073291a', list_id: '96d68d840eca9cd845d55a6c78e72873'},
      {client_id: '6a15598527185158b2690e852073291a', list_id: 'gdf654d65fg46fd546fgd54fgd65fd4'},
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
    new CampaignMonitorListsDimensionsReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              ListID: '96d68d840eca9cd845d55a6c78e72873',
              Name: 'List Imported for My First Campaign',
            },
            {
              ListID: '21fbef3ac03c1f528e4329237e483027',
              Name: 'Users',
            },
          ])
      ),
    'undefined',
    {
      type: 'lists_dimensions',
      client_id: '6a15598527185158b2690e852073291a',
      list_id: '96d68d840eca9cd845d55a6c78e72873',
    }
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get lists dimensions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res).toBeInstanceOf(DataResponse);
    expect(res.data).toBeDefined();

    expect(res.data.every((datum: any) => datum['list_id'])).toBeDefined();
    expect(res.data.every((datum: any) => datum['list_name'])).toBeDefined();
  });
});
