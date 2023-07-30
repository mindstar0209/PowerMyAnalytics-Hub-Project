import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {baseBuildData} from './util';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';

class MockAmazonMwsBaseReport extends BaseReports {
  type = 'returns_FBA';

  buildDataReport(
    res: DataResponse,
    config: AmazonMwsReportConfig,
    account: AmazonMwsAccount
  ): DataResponse | Promise<any> {
    baseBuildData(res);

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.amazon_order_id = fixed.order_id;
      fixed.date = fixed.return_date;
      fixed.quantity_returned_FBA = fixed.quantity;
      delete fixed.order_id;
      delete fixed.return_date;
      delete fixed.quantity;

      fixed.reason = fixed.reason.split('_').join(' ').toLowerCase();

      return fixed;
    });
  }
}

describe('Base Insights Report', () => {
  const account = {id: '123'} as unknown as AmazonMwsAccount;

  let report: BaseReports;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockAmazonMwsBaseReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns_FBA'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  function setupMockAsyncReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async downloadReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'downloadReport');
    return reportSpy;
  }

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async listingsReports(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'listingsReports');
    return reportSpy;
  }

  it('report should get async report', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });

  it('should throw error when config type is wrong', async () => {
    config.type = 'mock';
    await expect(() => report.report(account, dateRange, config)).rejects.toThrow(
      `Report type: '${config.type}' is unknown`
    );
  });

  it('should throw bad report data error', async () => {
    setupMockAsyncReport(
      () =>
        new DataResponse([
          {
            'seller-sku': '0550-01001',
            asin: '--',
            'item-name': 'Ouzo Candies - Ibis',
            price: 'xyz',
            'estimated-referral-fee-per-item': '2.39',
          },
        ])
    );
    const reportStatus = {processingStatus: 'DONE'};

    await expect(() => report.asyncReportData(account, dateRange, config, '', reportStatus)).rejects.toThrow(
      new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later')
    );
  });
});
