import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorAutomationsDimensionsReport} from './automations_dimensions.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig} from './_base_dimensions.report';

describe('CampaignMonitorAutomationsDimensionsReport', () => {
  const account = {
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
      },
    ],
  } as CampaignMonitorAccount;

  let report: CampaignMonitorAutomationsDimensionsReport;
  let dateRange: DateRange;

  const config = {
    type: 'automations_dimensions',
    client_id: '6a15598527185158b2690e852073291a',
  } as CampaignMonitorBaseDimensionsConfig;

  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorAutomationsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'automationsDimensionsReport.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockCampaignMonitorAPI {
      async getJourneys(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'getJourneys');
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
    new CampaignMonitorAutomationsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    config
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const journeys = await report.report(account, dateRange, config);

    expect(journeys).toEqual(new DataResponse([]));
  });

  it('should get automations dimensions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const journeys = await report.report(account, dateRange, config);

    expect(journeys).toBeDefined();
    expect(journeys.data[0].journey_id).toEqual('2a2f5dc2553cebba25021c268a1e49ca');
    expect(journeys.data[0].journey_name).toEqual('Onboarding');
    expect(journeys.data[0].journey_status).toEqual('Not started');
  });
});
