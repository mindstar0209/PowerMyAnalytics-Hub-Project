import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSOrdersReport} from './orders.report';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMWSConnector} from '../amazonmws.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonMWSReportConfig} from './_amazonMWSBaseReports';

describe('AmazonMWSOrdersReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMWSOrdersReport;
  let dateRange: DateRange;
  let config: AmazonMWSReportConfig;
  let data: any[];
  const reportInfo = 'mock';

  beforeEach(() => {
    report = new AmazonMWSOrdersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ordersReport.json'))));
  });

  const childToParentAsin = {
    B00A019X3E: 'B09HQD6H5C',
    B00BKIDX4Q: 'B09FJ29WQK',
  };

  const reportStatus = {processingStatus: 'DONE'};

  function setupMockReportDownload(func: CallableFunction) {
    class MockAmazonMWSAPI {
      async downloadReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
    jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
    jest.spyOn(AmazonMWSOrdersReport.prototype, 'report').mockResolvedValue(new AsyncDataResponse('some-token'));
    jest.spyOn(AmazonMWSOrdersReport.prototype, 'asyncReportStatus').mockResolvedValue(reportStatus);
    jest.spyOn(AmazonMWSOrdersReport.prototype, 'getParentAsins').mockResolvedValue(childToParentAsin);
    const reportSpy: jest.SpyInstance = jest.spyOn(api, 'downloadReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  report = new AmazonMWSOrdersReport();
  report.asyncPollingWait = 1000; // do not wait long time as with actual online requests
  testConnectorReport(
    account,
    new AmazonMWSConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    report,
    () => setupMockReportDownload(() => new DataResponse(data))
  );

  it('should get empty report', async () => {
    setupMockReportDownload(() => new DataResponse([]));

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockReportDownload(() => new DataResponse(data));

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0].parent_asin).toEqual('B09HQD6H5C');
    expect(res.data[1].parent_asin).toEqual(null);
  });
});
