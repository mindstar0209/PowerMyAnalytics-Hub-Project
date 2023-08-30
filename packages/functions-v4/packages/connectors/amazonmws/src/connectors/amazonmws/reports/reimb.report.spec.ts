import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsReimbReport} from './reimb.report';
import fs from 'fs';
import path from 'path';
import {AmazonMWSReportConfig} from './_baseReports';
import {setupMockAsyncReportDownload, testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMwsReimbReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMwsReimbReport;
  let dateRange: DateRange;
  let config: AmazonMWSReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new AmazonMwsReimbReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'reimb'};
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/reimb.json'))));
    testAmazonMWSBaseReport(account, new AmazonMwsReimbReport(), data, {type: 'reimb'});
  });

  it('should get empty report', async () => {
    setupMockAsyncReportDownload(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for reimb report', async () => {
    setupMockAsyncReportDownload(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0]).toHaveProperty('approval_date');
  });
});
