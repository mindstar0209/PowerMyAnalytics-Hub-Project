import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {EbayAccount} from '../../../ebay.account';
import {EbayConnector} from '../ebay.connector';
import {EbayItemsReport, EbayItemsReportConfig} from './items.report';
import {EbayAPIClient} from '../../../api/ebay.api';
import {EbayAuth} from '../../../auth/ebay.auth';
import * as fs from 'fs';
import path from 'path';
//TODO There is an error in 'connector.extend-online-spec.ts' test because the queries in child is empty
describe('EbayItemsReport', () => {
  const account = {id: '123456'} as unknown as EbayAccount;
  let report: EbayItemsReport;
  let dateRange: DateRange;
  let config: EbayItemsReportConfig;
  const data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'itemAndVariation.json'))));

  beforeEach(() => {
    report = new EbayItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'items'};
  });

  it('should always get empty report queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{ebayId: '123456'}]);
  });

  let reportSpy: jest.SpyInstance;

  function setupMockReport(func: CallableFunction) {
    class MockEbayAPIClientAPIClient extends EbayAPIClient {
      async items(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockEbayAPIClientAPIClient(account) as unknown as EbayAPIClient;
    jest.spyOn(EbayAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'items');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new EbayConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new EbayItemsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should not pass fields in deleteFields property', async () => {
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).not.toHaveProperty('Variations');
    expect(res.data[0]).not.toHaveProperty('SellerProfiles');
  });

  it('should include all "fixed" fields', async () => {
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.data[0]['SKU']).not.toEqual('');
    expect(res.data[0]['date']).toBeDefined();
    expect(res.data[0]['isVariations']).toEqual(false);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: 1});

    expect(reportSpyOn).toHaveBeenCalledWith({end: dateRange.end, start: dateRange.start}, 1);
    expect(res).toEqual(new DataResponse([], extras));
  });
});
