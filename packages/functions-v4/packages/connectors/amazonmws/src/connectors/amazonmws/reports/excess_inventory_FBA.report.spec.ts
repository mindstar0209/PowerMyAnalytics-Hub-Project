import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {
  AmazonMWSExcessInventoryFBAReport,
  AmazonMWSExcessInventoryFBAReportConfig,
} from './excess_inventory_FBA.report';
import fs from 'fs';
import path from 'path';
import {setupMockAsyncReportDownload, testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMWSExcessInventoryFBAReport', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

  let report: AmazonMWSExcessInventoryFBAReport;
  let dateRange: DateRange;
  let config: AmazonMWSExcessInventoryFBAReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new AmazonMWSExcessInventoryFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'excess_inventory_FBA', marketplace_id: 'ATVPDKIKX0DER'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123', marketplace_id: 'ATVPDKIKX0DER'}]);
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/excessInventoryFbaReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMWSExcessInventoryFBAReport(), data, {
      type: 'inventory',
      marketplace_id: 'ATVPDKIKX0DER',
    });
  });

  it('should get empty queries when account is not FBA accounts', async () => {
    account.isFBA = 'false';
    const queries = report.queries(account);

    expect(queries).toEqual([]);
  });

  it('should build data', async () => {
    setupMockAsyncReportDownload(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const reportInfo = 'mock';

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res.data[0]).toHaveProperty('marketplace_name');
    expect(res.data[0]).toHaveProperty('inventory_age');
    expect(res.data[0]).toHaveProperty('units_shipped');
    expect(res.data[0]).toHaveProperty('total_quantity_sellable');
  });
});
