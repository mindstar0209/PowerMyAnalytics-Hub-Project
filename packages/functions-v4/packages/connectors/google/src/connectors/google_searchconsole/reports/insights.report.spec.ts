import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {GoogleAccount} from '../../../google.account';
import {GoogleSearchConsoleConnector} from '../google_searchconsole.connector';
import {GoogleSearchConsoleInsightsReport, GoogleSearchConsoleInsightsReportDataConfig} from './insights.report';
import {GoogleAPIClient} from '../../../api/google.api';
import {GoogleAuth} from '../../../auth/google.auth';

describe('GoogleSearchConsoleInsightsReport', () => {
  const account = {
    id: '123456',
    searchConsoleSites: ['https://www.practicalecommerce.com'],
  } as unknown as GoogleAccount;

  let report: GoogleSearchConsoleInsightsReport;
  let dateRange: DateRange;
  let config: GoogleSearchConsoleInsightsReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new GoogleSearchConsoleInsightsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {
      type: 'insights',
      siteUrl: 'https://www.practicalecommerce.com',
      aggregationType: 'BY_PROPERTY',
      searchType: 'WEB',
      fields: ['date', 'query'],
    };
    data = [
      {
        keys: ['2023-08-02', 'seo'],
        clicks: 27,
        impressions: 4187,
        ctr: 0.006448531167900645,
        position: 70.49988058275615,
      },
      {
        keys: ['2023-08-02', 'image to text ai'],
        clicks: 22,
        impressions: 391,
        ctr: 0.056265984654731455,
        position: 4.838874680306905,
      },
    ];
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PAGE',
        searchType: 'WEB',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PAGE',
        searchType: 'IMAGE',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PAGE',
        searchType: 'VIDEO',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PAGE',
        searchType: 'NEWS',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PAGE',
        searchType: 'DISCOVER',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PAGE',
        searchType: 'GOOGLE_NEWS',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PROPERTY',
        searchType: 'WEB',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PROPERTY',
        searchType: 'IMAGE',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PROPERTY',
        searchType: 'VIDEO',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PROPERTY',
        searchType: 'NEWS',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PROPERTY',
        searchType: 'DISCOVER',
      },
      {
        siteUrl: 'https://www.practicalecommerce.com',
        aggregationType: 'BY_PROPERTY',
        searchType: 'GOOGLE_NEWS',
      },
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockGoogleAPI {
      async searchAnalyticsQuery(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockGoogleAPI() as unknown as GoogleAPIClient;
    jest.spyOn(GoogleAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'searchAnalyticsQuery');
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
    new GoogleSearchConsoleInsightsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {
      type: 'insights',
      siteUrl: 'https://www.practicalecommerce.com',
      aggregationType: 'BY_PROPERTY',
      searchType: 'WEB',
      fields: ['date', 'query'],
    }
  );

  it('should throw error when not allowed config combination', async () => {
    setupMockReport(() => new DataResponse(data));

    config.aggregationType = 'BY_PROPERTY';
    config.searchType = 'DISCOVER';
    await expect(report.report(account, dateRange, config)).rejects.toThrow();
  });

  it('should throw error when not allowed config  and dimensions combination', async () => {
    setupMockReport(() => new DataResponse(data));

    config.aggregationType = 'BY_PROPERTY';
    config.fields = ['page'];
    await expect(report.report(account, dateRange, config)).rejects.toThrow();
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].date).toEqual('2023-08-02');
    expect(res.data[0].query).toEqual('seo');
    expect(res.data[0]).not.toHaveProperty('keys');
  });

  it('should get total by date range report', async () => {
    setupMockReport(
      () =>
        new DataResponse([
          {
            keys: ['seo'],
            clicks: 27,
            impressions: 4187,
            ctr: 0.006448531167900645,
            position: 70.49988058275615,
          },
        ])
    );

    config.fields = ['query'];
    const res = await report.report(account, dateRange, config);

    expect(res.data[0].date).toEqual('2021-04-27');
  });

  it('should get report with country', async () => {
    setupMockReport(
      () =>
        new DataResponse([
          {
            keys: ['ISR'],
            clicks: 27,
            impressions: 4187,
            ctr: 0.006448531167900645,
            position: 70.49988058275615,
          },
        ])
    );

    config.fields = ['country'];
    const res = await report.report(account, dateRange, config);

    expect(res.data[0].country_code_alpha_3).toEqual('ISR');
    expect(res.data[0].country).toEqual('Israel');
    expect(res.data[0].country_code).toEqual('IL');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      'https://www.practicalecommerce.com',
      expect.objectContaining({startRow: 1000})
    );

    expect(res).toEqual(new DataResponse([], extras));
  });
});
