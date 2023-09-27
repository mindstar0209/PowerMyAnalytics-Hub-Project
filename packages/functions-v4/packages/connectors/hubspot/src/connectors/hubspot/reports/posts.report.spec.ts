import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotPostsReport} from './posts.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('HubspotPostsReport', () => {
  const account = {id: '123456', scopes: ['social']} as unknown as HubspotAccount;

  let report: HubspotPostsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotPostsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'posts'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/posts.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async getPosts(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getPosts');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotPostsReport(),
    () => setupMockReport(() => data),
    'undefined',
    {type: 'posts'}
  );

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);

    const query = queries[0];

    expect(query.account_id).toEqual('123456');
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const post = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(post.date).toEqual(new Date(1687445520000));
    expect(post.createdAt).toEqual(new Date(1687444872058));
    expect(post.post_id).toEqual('254045214');
    expect(post.text).toBeDefined();
    expect(post.image).toEqual('https://grow.presult.nl/hubfs/Google_Ads.jpg');
    expect(post.url).toEqual('https://www.linkedin.com/feed/update/urn:li:share:7077659526312665088');
    expect(post.status).toEqual('SUCCESS');
    expect(post.channel).toEqual('LinkedInStatus');
    expect(post.clicks).toEqual(42);
  });
});
