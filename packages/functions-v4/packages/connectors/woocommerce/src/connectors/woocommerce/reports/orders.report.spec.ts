import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceOrdersReport} from './orders.report';

describe('WoocommerceOrdersReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceOrdersReport;

  beforeEach(() => {
    report = new WooCommerceOrdersReport();
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{siteId: '123456'}]);
  });
});
