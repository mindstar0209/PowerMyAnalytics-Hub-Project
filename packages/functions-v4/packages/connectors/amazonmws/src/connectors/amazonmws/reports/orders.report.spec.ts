import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSOrdersReport} from './orders.report';
import {AmazonMWSReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {setupMockAsyncReportDownload, testAmazonMWSBaseReport} from './_baseReports.spec';
import {AmazonMWSReturnsReport} from './returns.report';

describe('AmazonMWSOrdersReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMWSOrdersReport;
  let dateRange: DateRange;
  let config: AmazonMWSReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new AmazonMWSOrdersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ordersReport.json'))));
  });

  describe('asyncReportData', () => {
    testAmazonMWSBaseReport(account, new AmazonMWSReturnsReport(), data, {type: 'orders'});
  });

  it('should get empty report', async () => {
    setupMockAsyncReportDownload(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};
    const reportInfo = 'undefined';

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockAsyncReportDownload(() => new DataResponse(data));
    const mockChildToParentAsin = {
      B00A019X3E: 'B09HQD6H5C',
      B00BKIDX4Q: 'B09FJ29WQK',
    };
    const mock = jest.spyOn(AmazonMWSOrdersReport.prototype, 'getParentAsins');
    mock.mockResolvedValue(mockChildToParentAsin);

    const reportStatus = {processingStatus: 'DONE'};
    const reportInfo = 'undefined';

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0].parent_asin).toEqual('B09HQD6H5C');
    expect(res.data[1].parent_asin).toEqual(null);
  });
});
