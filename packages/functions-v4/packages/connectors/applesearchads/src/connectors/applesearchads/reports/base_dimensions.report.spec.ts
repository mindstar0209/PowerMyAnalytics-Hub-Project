import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsReportDataConfig, AppleSearchAdsBaseDimensionsReport} from './base_dimensions.report';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAPIClient} from '../../../api/applesearchads.api';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';

class MockAppleSearchAdsDimensionsBaseReport extends AppleSearchAdsBaseDimensionsReport {
  type = 'mock';
  path = 'mock';

  buildData(res: DataResponse): any {
    return res;
  }
}

describe('Base dimension Report', () => {
  const account = {id: '123456'} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsBaseDimensionsReport;
  let data: any[];
  let dateRange: DateRange;
  let config: AppleSearchAdsReportDataConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockAppleSearchAdsDimensionsBaseReport();
    dateRange = {start: new Date('2023-04-20'), end: new Date('2023-05-22')};
    config = {type: 'ads'};
    data = []; // TODO
  });

  function setupMockReport(func: CallableFunction) {
    class MockAppleSearchAdsAPI {
      async dimensionsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAppleSearchAdsAPI() as unknown as AppleSearchAdsAPIClient;
    jest.spyOn(AppleSearchAdsAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'dimensionsReport');
    return reportSpy;
  }

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).toHaveProperty('date');
  });
});
