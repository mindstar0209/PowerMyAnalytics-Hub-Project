import {BaseShopifyOrdersAndLineItemsReport} from './_baseOrdersAndLineItemsReport';
import {ShopifyAccount} from '../../../shopify.account';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

class MockShopifyOrdersAndLineItemsBaseReport extends BaseShopifyOrdersAndLineItemsReport {
  type = 'mock';
  reportType = 'mock';

  buildData(): any {
    return new DataResponse([]);
  }
}
describe('ShopifyBaseOrdersAndLineItemsReports', () => {
  const account = {id: '123456'} as unknown as ShopifyAccount;
  let report: MockShopifyOrdersAndLineItemsBaseReport;

  beforeEach(() => {
    report = new MockShopifyOrdersAndLineItemsBaseReport();
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{shop_id: '123456'}]);
  });

  it('should get empty report queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([]);
  });
});
