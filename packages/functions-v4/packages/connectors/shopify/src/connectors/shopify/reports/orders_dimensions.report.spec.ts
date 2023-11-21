import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyOrdersDimensionsReport} from './orders_dimensions.report';
import {ShopifyBaseReport, ShopifyBaseReportConfig} from './_base.report';

describe('ShopifyOrdersDimensionsReport', () => {
  let report: ShopifyOrdersDimensionsReport;
  let account: ShopifyAccount;
  let dateRange: DateRange;
  let config: ShopifyBaseReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new ShopifyOrdersDimensionsReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_dimensions'};
    data = [{orders: {id: '123', amount: 125}, orders_dimensions: {id: '123', sku: '456'}}];
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{shop_id: '123456'}]);
  });

  describe('extended implementation of asyncReportData', () => {
    const originalImplementation = ShopifyBaseReport.prototype.asyncReportData;

    function mockSuperAsyncReportData(func: CallableFunction) {
      jest.spyOn(ShopifyBaseReport.prototype, 'asyncReportData').mockImplementation(func as any);
    }

    beforeAll(() => {
      mockSuperAsyncReportData(() => new DataResponse(data));
    });

    afterAll(() => {
      mockSuperAsyncReportData(originalImplementation);
    });

    it('should get an orders dimensions report', async () => {
      const res = await report.asyncReportData(account, dateRange, config, {}, {});
      const data = Array.from(res.data);
      expect(data).toEqual([{id: '123', sku: '456'}]);
    });
  });
});
