import {EbayAPIClient} from '../../../api/ebay.api';
import {EbayAuth} from '../../../auth/ebay.auth';
import {EbayAccount} from '../../../ebay.account';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import fs from 'fs';
import path from 'path';
import {EbayItemsAndVariationReport, EbayItemsAndVariationReportConfig} from './items_and_variations';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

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
    report = new EbayItemsAndVariationReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'items', page: 1};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'itemAndVariation.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{ebayId: '123456'}]);
  });

  it('should always get empty queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse({items: [], item_variations: []}));
  });

  it('should return Data response of items_report and items_variation_report', async () => {
    setupMockReport(() => new DataResponse(data));

    const itemAndVariation = await report.report(account, dateRange, config.page);

    expect(itemAndVariation.data.items).toBeDefined();
    expect(itemAndVariation.data.item_variations).toBeDefined();
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith({end: dateRange.end, start: dateRange.start}, 1000);
    expect(res).toEqual(new DataResponse({item_variations: [], items: []}, extras));
  });
});
