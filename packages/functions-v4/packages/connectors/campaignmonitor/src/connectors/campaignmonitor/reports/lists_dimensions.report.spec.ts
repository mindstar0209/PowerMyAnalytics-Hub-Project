import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorListsDimensionsReport} from './lists_dimensions.report';
import fs from 'fs';
import path from 'path';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig} from './_base_dimensions.report';

describe('CampaignMonitorListsDimensionsReport', () => {
  const account = {
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
      },
    ],
  } as CampaignMonitorAccount;

  const config = {
    type: 'lists_dimensions',
    client_id: '6a15598527185158b2690e852073291a',
  } as CampaignMonitorBaseDimensionsConfig;

  let report: CampaignMonitorListsDimensionsReport;
  let dateRange: DateRange;

  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorListsDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'listsDimensionsReport.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockCampaignMonitorAPI {
      async getLists(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'getLists');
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
    new CampaignMonitorListsDimensionsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    config
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const listsDimensions = await report.report(account, dateRange, config);

    expect(listsDimensions).toEqual(new DataResponse([]));
  });

  it('should get lists dimensions report', async () => {
    setupMockReport(() => new DataResponse(data));

    const listsDimensions = await report.report(account, dateRange, config);

    expect(listsDimensions).toBeInstanceOf(DataResponse);
    expect(listsDimensions.data).toBeDefined();

    expect(listsDimensions.data[0].list_id).toEqual('96d68d840eca9cd845d55a6c78e72873');
    expect(listsDimensions.data[0].list_name).toEqual('List Imported for My First Campaign');
  });
});
