import {AsyncDataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSMarketplaceReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';

class MockAmazonMwsLifeTimeBaseReport extends BaseLifeTimeReports {
  type = 'mock';
  groupKeys = ['mock'];
  buildDataReport(): any {
    return null;
  }
}

describe('Base Lifetime Report', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: BaseLifeTimeReports;
  let dateRange: DateRange;
  let config: AmazonMWSMarketplaceReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockAmazonMwsLifeTimeBaseReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'estimated_fee', marketplace_id: 'A1AM78C64UM0Y8'};
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async spByMarketplaceReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMWSAPIClient;
    jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'spByMarketplaceReport');
    return reportSpy;
  }

  it('should create async report', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });
});
