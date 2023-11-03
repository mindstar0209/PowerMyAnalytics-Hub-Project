// import {AmazonMWSAccount} from '../../../amazonmws.account';
// import {DateRange} from '@pma/shared/interfaces/date-range';
// import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
// import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
// import {AmazonMWSByMarketplaceReportConfig, queriesByMarketplace} from './util';
// import {BaseReports} from './_baseReports';
//
// export class AmazonMWSSalesAndTeaffic extends BaseReports {
//   type = 'sales_and_traffic';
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
//     const otherParams = {
//       dataStartTime: dateRange.start,
//       dataEndTime: dateRange.end,
//       reportOptions: {dateGranularity: 'DAY'},
//     };
//     // https://developer-docs.amazon.com/sp-api/docs/report-type-values-analytics
//     return client.spByMarketplaceReport(this.reportType, config.marketplace_id, otherParams);
//   }
//
//   buildData(res: DataResponse): DataResponse {
//     const data = res.data.salesAndTrafficByDate ?? [];
//     const report = data.map((item: any) => {
//       const {date, salesByDate, trafficByDate} = item;
//       return {
//         date,
//         sales: salesByDate,
//         traffic: trafficByDate,
//       };
//     });
//     return new DataResponse(report);
//   }
//
//   queries(account: AmazonMWSAccount) {
//     return queriesByMarketplace(account, 'sales_and_traffic');
//   }
// }
