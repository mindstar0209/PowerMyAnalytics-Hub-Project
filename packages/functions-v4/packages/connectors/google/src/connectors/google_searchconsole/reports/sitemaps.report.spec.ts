import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {GoogleAccount} from '../../../google.account';
import {GoogleSearchConsoleConnector} from '../google_searchconsole.connector';
import {GoogleSearchConsoleSitemapsReport, GoogleSearchConsoleInsightsReportDataConfig} from './sitemaps.report';
import {GoogleAuth} from '../../../auth/google.auth';
import {GoogleAPIClient} from '../../../api/google.api';

describe('GoogleSearchConsoleSitemapsReport', () => {
  const account = {
    id: '123456',
    searchConsoleSites: ['https://www.practicalecommerce.com'],
  } as unknown as GoogleAccount;

  let report: GoogleSearchConsoleSitemapsReport;
  let dateRange: DateRange;
  let config: GoogleSearchConsoleInsightsReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new GoogleSearchConsoleSitemapsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'sitemaps', siteUrl: 'https://www.practicalecommerce.com'};
    data = [
      {
        path: 'https://www.practicalecommerce.com/sitemapindex.xml',
        lastSubmitted: '2023-07-26T06:38:10.330Z',
        isPending: false,
        isSitemapsIndex: true,
        lastDownloaded: '2023-08-06T13:26:22.466Z',
        warnings: '4',
        errors: '0',
        contents: [
          {type: 'web', submitted: '7061', indexed: '23'},
          {type: 'news', submitted: '1', indexed: '0'},
        ],
      },
      {
        path: 'https://www.practicalecommerce.com/post.xml',
        lastSubmitted: '2019-08-03T17:53:58.723Z',
        isPending: false,
        isSitemapsIndex: false,
        type: 'sitemap',
        lastDownloaded: '2023-08-07T03:30:59.982Z',
        warnings: '0',
        errors: '0',
      },
    ];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{siteUrl: 'https://www.practicalecommerce.com'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockGoogleAPI {
      async sitemaps(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockGoogleAPI() as unknown as GoogleAPIClient;
    jest.spyOn(GoogleAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'sitemaps');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new GoogleSearchConsoleConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new GoogleSearchConsoleSitemapsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {type: 'sitemaps', siteUrl: 'https://www.practicalecommerce.com'}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].submitted_web).toEqual(7061);
    expect(res.data[0].submitted).toEqual(7062);
    expect(res.data[0]).not.toHaveProperty('contents');
  });
});
