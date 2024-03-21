import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import fs from 'fs';
import path from 'path';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {AmazonMWSSalesAndTraffic} from './sales_and_traffic.report';
import {setupMockReportDownload, testAmazonMWSBaseReport} from './_amazonMWSBaseReports.spec';

describe('AmazonMWSSalesAndTraffic', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

  let report: AmazonMWSSalesAndTraffic;
  let dateRange: DateRange;
  let config: AmazonMWSByMarketplaceReportConfig;
  let data: any[];
  const reportInfo = 'mock';

  beforeEach(() => {
    report = new AmazonMWSSalesAndTraffic();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/sales_and_traffic_report.json'))));
    testAmazonMWSBaseReport(account, new AmazonMWSSalesAndTraffic(), data);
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

    expect(res.data[0]).toHaveProperty('sales');
    expect(res.data[0]).toHaveProperty('traffic');
  });
});
