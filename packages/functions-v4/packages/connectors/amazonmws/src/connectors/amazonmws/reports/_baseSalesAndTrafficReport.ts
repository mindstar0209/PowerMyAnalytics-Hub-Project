// import {AmazonMWSAccount} from '../../../amazonmws.account';
// import {DateRange} from '@pma/shared/interfaces/date-range';
// import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
// import {AmazonMWSByMarketplaceReportConfig, queriesByMarketplace} from './util';
// import {BaseReports} from './_baseReports';
// import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
//
// // export function otherParams(dateRange: DateRange) {
// //   return {
// //     dataStartTime: dateRange.start,
// //     dataEndTime: dateRange.end,
// //     reportOptions: {
// //       dateGranularity: 'DAY',
// //       asinGranularity: 'SKU',
// //     },
// //   };
// // }
//
// export class AmazonMWSBaseSalesAndTraffic extends BaseReports {
//   type = 'base sales and traffic';
//   reportType = 'GET_SALES_AND_TRAFFIC_REPORT';
//   isJSON = true;
//
//   dataAvailabilityDescription = 'This report is available for the past 2 years';
//   dataAvailabilityDays = {start: 0, end: 729};
//   maxReportDays = 729;
//   isDateRangeExclusive = false;
//
//   async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
//     const client = AmazonMWSAuth.getClient(account);
//
//     // https://developer-docs.amazon.com/sp-api/docs/report-type-values-analytics
//     return client.spByMarketplaceReport(this.reportType, config.marketplace_id, otherParams, this.type);
//   }
//
//   async buildData(
//     res: DataResponse,
//     config: AmazonMWSByMarketplaceReportConfig,
//     account: AmazonMWSAccount,
//     dateRange: DateRange
//   ): Promise<DataResponse> {
//     {
//       const data = res.data.salesAndTrafficByDate ?? [];
//       const sales_and_traffic = data.map((item: any) => {
//         const {date, salesByDate, trafficByDate} = item;
//         return {
//           date,
//           sales: salesByDate,
//           traffic: trafficByDate,
//         };
//       });
//       return new DataResponse(sales_and_traffic);
//     }
//   }
//
//   queries(account: AmazonMWSAccount) {
//     return queriesByMarketplace(account, '');
//   }
// }
