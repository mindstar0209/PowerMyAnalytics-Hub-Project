import {BingProductsReport} from './products.report';

describe('BingProductsReport', () => {
  let report: BingProductsReport;

  beforeEach(() => {
    report = new BingProductsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
