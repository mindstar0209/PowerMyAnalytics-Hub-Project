import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSFeedbackReport} from './feedback.report';
import {AmazonMWSReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {setupMockAsyncReportDownload, testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMWSFeedbackReport', () => {
  const account = {id: '123', marketplace: 'ATVPDKIKX0DER'} as unknown as AmazonMWSAccount;

  let report: AmazonMWSFeedbackReport;
  let dateRange: DateRange;
  let config: AmazonMWSReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new AmazonMWSFeedbackReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'feedback'};
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/feedbackReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMWSFeedbackReport(), data, {type: 'feedback'});
  });

  it('should get empty report', async () => {
    setupMockAsyncReportDownload(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};
    const reportInfo = 'undefined';

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should translate and fix the data in report', async () => {
    setupMockAsyncReportDownload(
      () =>
        new DataResponse([
          {
            日付: '6.28.23',
          },
        ])
    );
    const reportStatus = {processingStatus: 'DONE'};
    const reportInfo = 'undefined';

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    expect(res.data[0].date).toEqual('2023-06-28');
  });

  it('should build data', async () => {
    setupMockAsyncReportDownload(() => new DataResponse(data));

    const reportStatus = {processingStatus: 'DONE'};
    const reportInfo = 'undefined';

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res.data[0]).not.toHaveProperty('Date');
    expect(res.data[0].date).toEqual('2023-06-28');
    expect(res.data[0]).not.toHaveProperty('Order ID');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
  });
});
