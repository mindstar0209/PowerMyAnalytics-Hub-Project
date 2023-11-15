import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyBaseReport, ShopifyBaseReportConfig} from './_base.report';
import {flatArray, mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {ShopifyAuth} from '../../../auth/shopify.auth';

export class ShopifyOrdersDimensionsReport extends ShopifyBaseReport {
  type = 'orders_dimensions';

  isOverrideDb = false;
  isDateRangeExclusive = true;
  maxReportDays = Infinity;

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig) {
    const client = ShopifyAuth.getClient(account);

    return client.createOrdersAndDimensionsBulkOperation(dateRange);
  }

  async asyncReportData(
    account: ShopifyAccount,
    dateRange: DateRange,
    config: ShopifyBaseReportConfig,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    const dataGenerator = await super.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
    const ordersDimensionsGenerator = mapGenerator(dataGenerator.data, (datum: any) => datum[this.type]);

    return new DataResponse(ordersDimensionsGenerator);
  }

  buildData(res: Generator) {
    return flatArray<any[]>(
      mapGenerator(res, (o: any) => {
        o.date = o.processedAt;
        o.order_id = this.extractId(o.id);
        delete o.id;

        o.channel = o.publication; // channel is deprecated. use publication instead.
        delete o.publication;

        o.order_refund_created_at = undefined; // find latest refund date
        const refunds = o.refunds || [];
        refunds.forEach((r: any) => {
          o.order_refund_created_at = o.order_refund_created_at > r.createdAt ? o.order_refund_created_at : r.createdAt;
        });
        delete o.refunds;

        // order and customer tags #1879
        o.tags = (o.tags || []).join(', ');
        if (o.customer) {
          o.customer.tags = o.customer.tags ? o.customer.tags.join(', ') : null;
          o.customerID = this.extractId(o.customer.id);
        }
        o.payment_method = (o.paymentGatewayNames || []).join(', ');
        delete o.paymentGatewayNames;

        o.is_returning_customer = o.customerJourneySummary ? o.customerJourneySummary.customerOrderIndex > 1 : false;

        // asking about better wat to get referrer source - https://community.shopify.com/c/Shopify-APIs-SDKs/Traffic-referrer-source-via-Shopify-Admin-API-GraphiQL/m-p/675954#M45914
        o.referrer_source = 'Direct';
        if (o.customerJourneySummary) {
          if (!o.customerJourneySummary.lastVisit) {
            // lastVisit is firstVisit if you only have firstVisit
            o.customerJourneySummary.lastVisit = o.customerJourneySummary.firstVisit;
          }
          o.referrer_source = o.customerJourneySummary.lastVisit
            ? o.customerJourneySummary.lastVisit.sourceType
              ? o.customerJourneySummary.lastVisit.sourceType
              : o.customerJourneySummary.lastVisit.source === 'direct'
              ? o.referrer_source
              : 'Unknown'
            : 'Unknown';
        }

        // customerJourney is deprecated, use customerJourneySummary, but keep the old name for not breaking reports
        o.customerJourney = o.customerJourneySummary;
        delete o.customerJourneySummary;

        return o;
      })
    );
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount) {
    return super.queries(account);
  }
}
