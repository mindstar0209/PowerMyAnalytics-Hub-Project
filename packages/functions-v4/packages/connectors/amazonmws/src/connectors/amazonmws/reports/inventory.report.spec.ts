import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsInventoryReport} from './inventory.report';
import fs from 'fs';
import path from 'path';
import {AmazonMWSMarketplaceReportConfig} from './_baseLifeTimeReports';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {setupMockAsyncReportDownload, testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMwsInventoryReport', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

  let report: AmazonMwsInventoryReport;
  let dateRange: DateRange;
  let config: AmazonMWSMarketplaceReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new AmazonMwsInventoryReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory', marketplace_id: 'ATVPDKIKX0DER'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {account_id: '123', marketplace_id: 'A1AM78C64UM0Y8'},
      {account_id: '123', marketplace_id: 'A2EUQ1WTGCTBG2'},
      {account_id: '123', marketplace_id: 'ATVPDKIKX0DER'},
    ]);
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/inventoryReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMwsInventoryReport(), data, {
      type: 'inventory',
      marketplace_id: 'ATVPDKIKX0DER',
    });
  });

  it('should get empty report', async () => {
    setupMockAsyncReportDownload(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for inventory report', async () => {
    setupMockAsyncReportDownload(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0].marketplace_name).toEqual('United States');
    expect(res.data[0]).toHaveProperty('asin');
    expect(res.data[0]).toHaveProperty('inventory_quantity');
    expect(res.data[0]).not.toHaveProperty('asin1');
    expect(res.data[0]).not.toHaveProperty('quantity');
  });

  it('should translate the report', async () => {
    setupMockAsyncReportDownload(
      () =>
        new DataResponse([
          {
            'Título del producto': 'Ouzo Candies - Ibis',
            'item-description': '',
            'listing-id': '0322ZPL4QQL',
            'seller-sku': '0550-01001',
            Precio: '34.2',
            quantity: '1',
            'Fecha de creación': '03/22/2022 08:00:30 PDT',
            asin1: 'B005UQKGZS',
          },
        ])
    );
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    expect(res.data[0].open_date).toEqual('2022-03-22');
  });

  it('should throw error when return quantity field is no number', async () => {
    data[0]['quantity'] = 'string';
    setupMockAsyncReportDownload(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    await expect(() => report.asyncReportData(account, dateRange, config, '', reportStatus)).rejects.toThrow(
      new Error('quantity should be a number')
    );
  });

  it('should throw bad report data error', async () => {
    setupMockAsyncReportDownload(
      () =>
        new DataResponse([
          {
            'seller-sku': '0550-01001',
            'item-name': 'Ouzo Candies - Ibis',
            price: '22.2',
          },
          {
            'seller-sku': '0550-01001',
            'item-name': 'Ouzo Candies - Ibis',
            price: 'xyz',
          },
        ])
    );
    const reportStatus = {processingStatus: 'DONE'};

    await expect(() => report.asyncReportData(account, dateRange, config, '', reportStatus)).rejects.toThrow(
      new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later')
    );
  });
});
