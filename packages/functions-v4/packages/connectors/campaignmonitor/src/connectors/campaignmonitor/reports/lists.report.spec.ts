import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorConnector} from '../campaignmonitor.connector';
import {CampaignMonitorListsReport, CampaignMonitorListsReportConfig} from './lists.report';
import {CampaignMonitorAPIClient} from '../../../api/campaignmonitor.api';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import * as fs from 'fs';
import path from 'path';

describe('CampaignMonitorListsReport', () => {
  const account = {
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
        lists: ['96d68d840eca9cd845d55a6c78e72873'],
      },
    ],
  } as CampaignMonitorAccount;

  const config = {
    type: 'lists',
    list_id: '96d68d840eca9cd845d55a6c78e72873',
    client_id: '6a15598527185158b2690e852073291a',
  } as CampaignMonitorListsReportConfig;

  let report: CampaignMonitorListsReport;
  let dateRange: DateRange;

  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorListsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};

    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'listsReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {list_id: '96d68d840eca9cd845d55a6c78e72873', client_id: '6a15598527185158b2690e852073291a'},
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockCampaignMonitorAPI {
      async listStats(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'listStats');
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
    new CampaignMonitorListsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    config
  );

  it('should get list report', async () => {
    setupMockReport(() => data);

    const lists = await report.report(account, dateRange, config);

    expect(lists).toBeInstanceOf(DataResponse);

    const list = lists.data[0];

    expect(list).toBeDefined();
    expect(list).toHaveProperty('date');
    expect(list.date).toBeInstanceOf(Date);
  });
});
