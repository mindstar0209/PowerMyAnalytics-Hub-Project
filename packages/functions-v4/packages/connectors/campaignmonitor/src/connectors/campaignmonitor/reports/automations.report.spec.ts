import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorAutomationsReport, CampaignMonitorAutomationsReportConfig} from './automations.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';

describe('CampaignMonitorAutomationsReport', () => {
  const account = {
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
        journeys: ['2a2f5dc2553cebba25021c268a1e49ca'],
      },
    ],
  } as CampaignMonitorAccount;

  const config = {
    type: 'automations',
    journey_id: '2a2f5dc2553cebba25021c268a1e49ca',
    client_id: '6a15598527185158b2690e852073291a',
  } as CampaignMonitorAutomationsReportConfig;

  let report: CampaignMonitorAutomationsReport;
  let dateRange: DateRange;

  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorAutomationsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};

    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'automationsReport.json'))));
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
      async journeySummary(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'journeySummary');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CampaignMonitorConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new CampaignMonitorAutomationsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    config
  );

  it('should get automations report', async () => {
    setupMockReport(() => new DataResponse(data));

    const journey = await report.report(account, dateRange, config);

    expect(journey.data[0]).not.toHaveProperty('EmailID');
    expect(journey.data[0]).not.toHaveProperty('Name');

    expect(journey.data[0].automation.email_id).toEqual('d3bc98dae1ff8806eaad8cfcfe187821');
    expect(journey.data[0].automation.email_name).toEqual('Welcome');
    expect(journey.data[0].date).toBeDefined();
  });
});
