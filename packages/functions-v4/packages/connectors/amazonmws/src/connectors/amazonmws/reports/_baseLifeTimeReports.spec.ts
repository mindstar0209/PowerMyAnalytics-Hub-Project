import {AmazonMwsReportConfig} from './_baseReports';
import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {baseBuildData, fixDate} from './util';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {amazonMWSMarketplaces} from '../constants';
import {BaseLifeTimeReports} from './_baseLifeTimeReports';

class MockAmazonMwsLifeTimeBaseReport extends BaseLifeTimeReports {
  type = 'estimated_fee';

  buildDataReport(res: DataResponse, config: AmazonMwsReportConfig, account: AmazonMwsAccount): DataResponse {
    baseBuildData(res);
    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

    const today = fixDate();

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = today;
      fixed.marketplace_name = marketplaceName;

      Object.keys(fixed).forEach(key => {
        fixed[key] = fixed[key] === '--' ? null : fixed[key];
      });
      return fixed;
    });
  }
}

describe('Base Insights Report', () => {
  const account = {id: '123'} as unknown as AmazonMwsAccount;

  let report: BaseLifeTimeReports;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockAmazonMwsLifeTimeBaseReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'estimated_fee'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async listingsMarketplaceReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'listingsMarketplaceReport');
    return reportSpy;
  }

  it('report should get async report', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));
    config.marketplace_id = 'A1AM78C64UM0Y8';
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });

  it('should throw error when config type is wrong', async () => {
    config.type = 'mock';
    await expect(() => report.report(account, dateRange, config)).rejects.toThrow(
      `Report type: '${config.type}' is unknown`
    );
  });

  it('should throw error when there is no marketplace_id', async () => {
    setupMockReport(() => new DataResponse([]));
    await expect(() => report.report(account, dateRange, config)).rejects.toThrow(
      'Listings report must have marketplace_id'
    );
  });
});
