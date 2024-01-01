import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsReportDataConfig, AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';

class MockAppleSearchAdsInsightsBaseReport extends AppleSearchAdsBaseInsightsReport {
  type = 'mock';
  path = 'mock';
}

describe('Base insights Report', () => {
  const account = {id: '123456'} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsBaseInsightsReport;
  let data: any[];
  let dateRange: DateRange;
  let config: AppleSearchAdsReportDataConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockAppleSearchAdsInsightsBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'ads'};
    data = []; // TODO
  });

  function setupMockReport(func: CallableFunction) {
    class MockAppleSearchAdsAPI {
      async insightsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAppleSearchAdsAPI() as unknown as AppleSearchAdsAPIClient;
    jest.spyOn(AppleSearchAdsAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'insightsReport');
    return reportSpy;
  }

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).toHaveProperty('date');
  });
});
