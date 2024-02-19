import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSConnector} from '../amazonmws.connector';
import {AmazonMWSFeesReport, AmazonMWSFeesReportConfig} from './fees.report';
import path from 'path';
import * as fs from 'fs';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';

describe('AmazonMWSFeesReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMWSFeesReport;
  let dateRange: DateRange;
  let config: AmazonMWSFeesReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMWSFeesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'fees'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/feesReport.json'))));
  });

  it('should get the correct report queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMWSAPI {
      async fees(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
    jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'fees');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMWSConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new AmazonMWSFeesReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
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
