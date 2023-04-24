import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceLineItemsReport} from './line_items.report';

describe('WooCommerceLineItemsReport', () => {
  const account = {id: '123456'} as unknown as WooCommerceAccount;

  let report: WooCommerceLineItemsReport;

  beforeEach(() => {
    report = new WooCommerceLineItemsReport();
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
