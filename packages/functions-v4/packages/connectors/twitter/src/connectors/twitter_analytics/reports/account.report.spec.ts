import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterConnector} from '../twitter_analytics.connector';
import {TwitterAccountReport, TwitterAccountReportConfig} from './account.report';
import {TwitterAPIClient} from '../../../api/twitter.api';
import {TwitterAuth} from '../../../auth/twitter.auth';
import * as fs from 'fs';
import path from 'path';

describe('TwitterAccountReport', () => {
  const account = {id: '123456'} as unknown as TwitterAccount;

  let report: TwitterAccountReport;
  let dateRange: DateRange;
  let config: TwitterAccountReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new TwitterAccountReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'account'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'account-info.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{accountId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTwitterAPI {
      async accountInfo(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTwitterAPI() as unknown as TwitterAPIClient;
    jest.spyOn(TwitterAuth, 'getClient').mockImplementation(() => api);

    return jest.spyOn(api, 'accountInfo');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TwitterConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new TwitterAccountReport(),
    () => setupMockReport(() => data)
  );

  it('should get report', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].name).toEqual('Power My Analytics');
    expect(res.data[0].followers_count).toEqual(637);
    expect(res.data[0].statuses_count).toEqual(193);
    expect(res.data[0].status_retweet_count).toEqual(1);
    expect(res.data[0].status_favorite_count).toEqual(0);
  });
});
