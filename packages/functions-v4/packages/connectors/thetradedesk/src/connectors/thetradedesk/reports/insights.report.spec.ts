import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {TheTradeDeskReportConfig} from './_baseReport';
import fs from 'fs';
import path from 'path';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {TheTradeDeskConnector} from '../thetradedesk.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TheTradeDeskInsightsReport} from './insights.report';

describe('TheTradeDeskInsightsReport', () => {
  const account = {id: 'partner-id', advertisers: [{id: 'xyz'}, {id: 'abc'}]} as unknown as TheTradeDeskAccount;

  let report: TheTradeDeskInsightsReport;
  let dateRange: DateRange;
  let config: TheTradeDeskReportConfig;
  let data: any;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TheTradeDeskInsightsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', advertiser_id: 'xyz'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'insights.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account);

    expect(queries).toEqual([{advertiser_id: 'xyz'}, {advertiser_id: 'abc'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTheTradeDeskAPI {
      async insightsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTheTradeDeskAPI() as unknown as TheTradeDeskAPIClient;
    jest.spyOn(TheTradeDeskAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'insightsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TheTradeDeskConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new TheTradeDeskInsightsReport(),
    () => setupMockReport(() => data),
    undefined,
    {advertiser_id: 'abc'}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => []);

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should report insights report', async () => {
    setupMockReport(() => data);

    const insights = await report.report(account, dateRange, config);

    expect(insights.data[0].CPM).toEqual(3.049323301699353);
  });
});
