import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterConnector} from '../twitter_analytics.connector';
import {TwitterTweetsReport, TwitterTweetsReportConfig} from './tweets.report';
import {TwitterAPIClient} from '../../../api/twitter.api';
import {TwitterAuth} from '../../../auth/twitter.auth';
import * as fs from 'fs';
import path from 'path';

describe('TwitterTweetsReport', () => {
  const account = {id: '123456', adAccounts: [{id: '111'}, {id: '333'}]} as unknown as TwitterAccount;

  let report: TwitterTweetsReport;
  let dateRange: DateRange;
  let config: TwitterTweetsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new TwitterTweetsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'tweets', ad_accountId: '111'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'tweets.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{ad_accountId: '111'}, {ad_accountId: '333'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTwitterAPI {
      async tweets(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTwitterAPI() as unknown as TwitterAPIClient;
    jest.spyOn(TwitterAuth, 'getClient').mockImplementation(() => api);

    return jest.spyOn(api, 'tweets');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TwitterConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new TwitterTweetsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an empty report if no adAccount', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report({} as TwitterAccount, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].tweet_id).toEqual('1670795984559919105');
    expect(res.data[0].text).toBeDefined();
    expect(res.data[0].url).toEqual('https://twitter.com/i/web/status/1670795984559919105');
    expect(res.data[0].attachedUrl).toBeNull();
    expect(res.data[0].main_media_url).toEqual('https://pbs.twimg.com/media/Fy_cEZXXwAE7gcY.jpg');
    expect(res.data[0].all_media).toEqual('https://pbs.twimg.com/media/Fy_cEZXXwAE7gcY.jpg');
    expect(res.data[0].retweet_count).toEqual(0);
    expect(res.data[0].favorite_count).toEqual(0);

    expect(res.data[1].attachedUrl).toEqual('https://www.youtube.com/watch?v=GR8CInCBBdU');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(config.ad_accountId, 1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
