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
import {toShortISO} from '../../../../../../../../shared/utils/date/date';

describe('CampaignMonitorListsReport', () => {
  const account = {
    id: 'testy-tester@testercloud-com',
    email: 'testy.tester@testercloud.com',
    name: 'Testy Tester',
    clients: [
      {
        id: '6a15598527185158b2690e852073291a',
        currency: 'USD',
        name: 'Testy Tester',
        lists: ['96d68d840eca9cd845d55a6c78e72873'],
      },
    ],
  } as CampaignMonitorAccount;

  let report: CampaignMonitorListsReport;
  let dateRange: DateRange;
  let config = {} as CampaignMonitorListsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new CampaignMonitorListsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {
      type: 'lists',
      list_id: '96d68d840eca9cd845d55a6c78e72873',
      client_id: '6a15598527185158b2690e852073291a',
    };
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
      async getListsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCampaignMonitorAPI() as unknown as CampaignMonitorAPIClient;
    jest.spyOn(CampaignMonitorAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'getListsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CampaignMonitorConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new CampaignMonitorListsReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              TotalActiveSubscribers: 1000000,
              NewActiveSubscribersToday: 659,
              NewActiveSubscribersYesterday: 46,
              NewActiveSubscribersThisWeek: 558,
              NewActiveSubscribersThisMonth: 654,
              NewActiveSubscribersThisYear: 459,
              TotalUnsubscribes: 59,
              UnsubscribesToday: 5,
              UnsubscribesYesterday: 1,
              UnsubscribesThisWeek: 9,
              UnsubscribesThisMonth: 11,
              UnsubscribesThisYear: 16,
              TotalDeleted: 5,
              DeletedToday: 1,
              DeletedYesterday: 2,
              DeletedThisWeek: 9,
              DeletedThisMonth: 10,
              DeletedThisYear: 10,
              TotalBounces: 80,
              BouncesToday: 3,
              BouncesYesterday: 2,
              BouncesThisWeek: 20,
              BouncesThisMonth: 60,
              BouncesThisYear: 80,
            },
          ])
      ),
    'undefined',
    {
      type: 'lists',
      list_id: '96d68d840eca9cd845d55a6c78e72873',
      client_id: '6a15598527185158b2690e852073291a',
    }
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(JSON.stringify(res)).toEqual(JSON.stringify(new DataResponse([])));
  });

  it('should get listsReport', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse(data));

    expect(res.data[0]).toHaveProperty('date');
    expect(res.data[0].date).toEqual(toShortISO(new Date()));
  });
});
