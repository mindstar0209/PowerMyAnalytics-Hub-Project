import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {
  CampaignMonitorAutomationsDimensionsReport,
  CampaignMonitorAutomationsDimensionsReportConfig,
} from './automations_dimensions.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';

describe('CampaignMonitorAutomationsDimensionsReport', () => {
  const account = {
    id: 'testy-tester@testercloud-com',
    email: 'testy.tester@testercloud.com',
    name: 'Testy Tester',
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
        currency: 'USD',
        name: 'Testy Tester',
        journeys: ['2a2f5dc2553cebba25021c268a1e49ca'],
      },
    ],
  } as CampaignMonitorAccount;

  let report: CampaignMonitorAutomationsDimensionsReport;
  let dateRange: DateRange;
  let config: CampaignMonitorAutomationsDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorAutomationsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {
      type: 'automations_dimensions',
      client_id: '6a15598527185158b2690e852073291a',
      journey_id: '2a2f5dc2553cebba25021c268a1e49ca',
    };
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'automationsDimensionsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {
        client_id: '6a15598527185158b2690e852073291a',
        journey_id: '2a2f5dc2553cebba25021c268a1e49ca',
      },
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
    new CampaignMonitorAutomationsDimensionsReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              ListID: '21fbef3ac03c1f528e4329237e483027',
              JourneyID: '2a2f5dc2553cebba25021c268a1e49ca',
              Name: 'Onboarding',
              Status: 'Not started',
            },
          ])
      ),
    'undefined',
    {
      type: 'automations_dimensions',
      client_id: '6a15598527185158b2690e852073291a',
      journey_id: '2a2f5dc2553cebba25021c268a1e49ca',
    }
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get automationsDimensionsReport', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res).toBeDefined();
    expect(res.data[0].journey_id).toEqual('2a2f5dc2553cebba25021c268a1e49ca');
    expect(res.data[0].journey_name).toEqual('Onboarding');
    expect(res.data[0].journey_status).toEqual('Not started');
  });
});
