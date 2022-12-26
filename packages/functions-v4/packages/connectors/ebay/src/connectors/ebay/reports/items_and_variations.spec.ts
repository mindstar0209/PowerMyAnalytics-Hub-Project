import {EbayAPIClient} from '../../../api/ebay.api';
import {EbayAuth} from '../../../auth/ebay.auth';
import {EbayAccount} from '../../../ebay.account';
import {EbayItemsReport} from './items.report';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import fs from 'fs';
import path from 'path';
import {EbayItemsAndVariationReport, EbayItemsAndVariationReportConfig} from './items_and_variations';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export function setupMockReport(func: CallableFunction) {
  class MockEbayAPI {
    async items(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockEbayAPI() as unknown as EbayAPIClient;
  jest.spyOn(EbayAuth, 'getClient').mockImplementation(() => api);
  return jest.spyOn(api, 'items');
}

describe('EbayItemsAndVariationReport', () => {
  const account = {id: '123456'} as unknown as EbayAccount;

  let report: EbayItemsAndVariationReport;
  let dateRange: DateRange;
  let config: EbayItemsAndVariationReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new EbayItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'items'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'itemsReport.json'))));
    // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  it('should always get empty report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse({items_report: [], items_variation_report: []}));
  });

  it('should have items_report and items_variation_report entries', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.items_report).toBeDefined();
    expect(res.data.items_variation_report).toBeDefined();
  });
});
