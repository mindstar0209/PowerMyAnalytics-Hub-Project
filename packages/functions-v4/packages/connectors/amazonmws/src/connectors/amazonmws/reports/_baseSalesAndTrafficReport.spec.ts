// import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
// import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
// import {AmazonMWSAccount} from '../../../amazonmws.account';
// import {setupMockReportDownload} from './_baseReports.spec';
// import {AmazonMWSByMarketplaceReportConfig} from './util';
// import {AmazonMWSBaseSalesAndTraffic} from './_baseSalesAndTrafficReport';
//
// describe('AmazonMWSSalesAndTrafficBase', () => {
//   const account = {
//     id: '123',
//     marketplace: 'ATVPDKIKX0DER',
//     marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
//   } as unknown as AmazonMWSAccount;
//
//   let report: AmazonMWSBaseSalesAndTraffic;
//   let dateRange: DateRange;
//   let config: AmazonMWSByMarketplaceReportConfig;
//   const reportInfo = 'mock';
//
//   beforeEach(() => {
//     report = new AmazonMWSBaseSalesAndTraffic();
//   });
//
//   it('should get the correct queries', async () => {
//     const queries = report.queries(account as any);
//
//     expect(queries).toEqual([
//       {account_id: '123', marketplace_id: 'A1AM78C64UM0Y8'},
//       {account_id: '123', marketplace_id: 'A2EUQ1WTGCTBG2'},
//       {account_id: '123', marketplace_id: 'ATVPDKIKX0DER'},
//     ]);
//   });
//
//   it('should get empty report', async () => {
//     setupMockReportDownload(() => new DataResponse([]));
//
//     const reportStatus = {processingStatus: 'DONE'};
//
//     const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
//
//     expect(res).toEqual(new DataResponse([]));
//   });
// });
