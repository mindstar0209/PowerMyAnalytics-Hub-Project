import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceOrdersDimensionsReport} from './orders_dimensions.report';

describe('WoocommerceOrdersDimensionsReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceOrdersDimensionsReport;

  beforeEach(() => {
    report = new WooCommerceOrdersDimensionsReport();
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct reportQueries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{siteId: '123456'}]);
  });
});
