import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {BaseDataInvariantReports} from './_amazonMWSBaseDateInvariantReports';

class MockAmazonMWSDataInvariantBaseReport extends BaseDataInvariantReports {
  type = 'mock';
  reportType = 'mock';

  buildData(): any {
    return new DataResponse([]);
  }
}

describe('Base Insights Report', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: BaseDataInvariantReports;
  let dateRange: DateRange;
  let config: AmazonMWSByMarketplaceReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockAmazonMWSDataInvariantBaseReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory', marketplace_id: 'A1AM78C64UM0Y8'};
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMWSAPI {
      async spByMarketplaceReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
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
