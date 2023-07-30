import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsConnector} from '../amazonmws.connector';
import {AmazonMwsFeesReport, AmazonMwsFeesReportConfig} from './fees.report';
import path from 'path';
import * as fs from 'fs';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';

describe('AmazonMwsFeesReport', () => {
  const account = {id: '123'} as unknown as AmazonMwsAccount;

  let report: AmazonMwsFeesReport;
  let dateRange: DateRange;
  let config: AmazonMwsFeesReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsFeesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'fees'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/feesReport.json'))));
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async fees(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'fees');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMwsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AmazonMwsFeesReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    expect(res.data[0]).toHaveProperty('date');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0]).toHaveProperty('OrderItemId');
    expect(res.data[0]).toHaveProperty('sku');
    expect(res.data[0].category).toEqual('ItemCharges');
    expect(res.data[0]).toHaveProperty('type');
    expect(res.data[0]).toHaveProperty('amount');
    expect(res.data[0]).toHaveProperty('currency');
    expect(res.data[1].category).toEqual('ItemFees');
    expect(res.data[2].category).toEqual('ItemPromotions');
  });
});
