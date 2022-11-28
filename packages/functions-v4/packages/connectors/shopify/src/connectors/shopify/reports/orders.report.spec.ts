import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyOrdersReport} from './orders.report';
import {ShopifyOrdersAndDimensionsReport} from './orders_and_dimensions.report';
import {ShopifyBaseReportConfig} from './_base.report';
import {testShopifyBaseReport} from './_base.report.extend-spec';

describe('ShopifyOrdersReport', () => {
  let report: ShopifyOrdersReport;
  let account: ShopifyAccount;
  let dateRange: DateRange;
  let config: ShopifyBaseReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new ShopifyOrdersReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders'};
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

  function setupMockAsyncReportData(func: CallableFunction) {
    return jest
      .spyOn(ShopifyOrdersAndDimensionsReport.prototype, 'asyncReportData')
      .mockResolvedValue(new DataResponse(data));
  }

  it('should get an orders report', async () => {
    setupMockAsyncReportData(() => new DataResponse(data));

    const res = await report.asyncReportData(account, dateRange, config, {}, {});

    expect(res).toEqual(new DataResponse([{id: '123', amount: 125}]));
  });

  describe('asyncReportData', () => {
    testShopifyBaseReport(
      new ShopifyOrdersReport(),
      '{"id": "gid://shopify/Order/456", "processedAt": "2022-04-27T22:05:07"}'
    );
  });
});
