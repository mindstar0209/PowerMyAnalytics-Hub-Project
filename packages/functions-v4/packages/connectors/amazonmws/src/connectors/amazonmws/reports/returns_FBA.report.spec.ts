import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSReturnsFBAReport} from './returns_FBA.report';
import fs from 'fs';
import path from 'path';
import {AmazonMWSReportConfig} from './_amazonMWSBaseReports';
import {setupMockReportDownload, testAmazonMWSBaseReport} from './_amazonMWSBaseReports.spec';

describe('AmazonMWSReturnsFBAReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMWSReturnsFBAReport;
  let dateRange: DateRange;
  let config: AmazonMWSReportConfig;
  let data: any[];
  const reportInfo = 'mock';

  beforeEach(() => {
    report = new AmazonMWSReturnsFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns_FBA'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/returnsFbaReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMWSReturnsFBAReport(), data);
  });

  it('should get empty queries when account is not FBA account', async () => {
    account.isFBA = 'false';
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get empty report', async () => {
    setupMockReportDownload(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockReportDownload(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    expect(res.data[0]).toHaveProperty('product_name');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0]).toHaveProperty('quantity_returned_FBA');
    expect(res.data[0]).not.toHaveProperty('order_id');
    expect(res.data[0]).not.toHaveProperty('return_date');
    expect(res.data[0]).not.toHaveProperty('quantity');
    expect(res.data[0].reason).toEqual('damaged by carrier');
  });
});
