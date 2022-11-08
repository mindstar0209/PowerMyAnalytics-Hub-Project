import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyAuth} from '../../../auth/shopify.auth';

export type ShopifyLineItemsReportConfig = ReportDataConfig;

export class ShopifyLineItemsReport extends ConnectorReport<ShopifyAccount, ShopifyLineItemsReportConfig> {
  type = 'line_items';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  joins = {
    orders_dimensions: {isUnique: true, keys: ['order_id']},
    inventory: {isUnique: true, keys: ['product_id']},
    inventory_variations: {isUnique: true, keys: ['product_id', 'sku']},
  };

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyLineItemsReportConfig) {
    const client = ShopifyAuth.getClient(account);

    // TODO
    /*
            const timezone = account.timezone;
        const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).utc().format();
        const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).utc().format();
        // no live report live requests because of the bulk operations limit (only 1 at time)
        if (config.fields) {
            return new DataResponse([]);
        }
        let query;
        switch (config.type) {
            case 'orders_and_dimensions':
            case 'orders':
            case 'orders_dimensions':
            case 'line_items':
                query = `
     orders(query:"(processed_at:>'${start}' processed_at:<'${end}') OR (updated_at:>'${start}' updated_at:<'${end}')")
      {
        edges
        {
          node
          {
            id
            processedAt
            ${shopify_config_1.innerQuery[config.type]}
          }
        }
      }
    `;
                break;
            case 'inventory':
            case 'inventory_variations':
                query = `
     products
      {
        edges
        {
          node
          {
            id
            ${shopify_config_1.innerQuery[config.type]}
          }
        }
      }
    `;
                break;
            default:
                throw new Error('Must supply type');
        }
        const createAsyncQuery = `mutation {
      bulkOperationRunQuery(
       query: """
       {
        ${query}
       }
       """
       ) {
        bulkOperation {
          id
          status
        }
        userErrors {
          field
          message
        }
      }
    }`;
        const res = await this.provider.requestReport(account.token, createAsyncQuery);
        if (res.bulkOperationRunQuery.bulkOperation) {
            return new AsyncDataResponse(res.bulkOperationRunQuery.bulkOperation.id);
        }
        else {
            const message = res.bulkOperationRunQuery.userErrors[0].message;
            if (message) {
                if (message.indexOf('is already in progress') > -1) { // A bulk operation for this app and shop is already in progress
                    throw new TryAgainSoonError(message);
                }
                else {
                    throw new Error('Investigate report creation failed: ' + message);
                }
            }
            else {
                throw new Error(JSON.stringify(res.bulkOperationRunQuery));
            }
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: ShopifyAccount) {
    // TODO
    /*
            if (this.configMainKey) {
            throw new Error('Queries must be overwritten when configMainKey is set');
        }
        const configs = [{ [this.mainKey]: account.id }];
        const tasks = {};
        this.reportTypes.forEach(t => tasks[t] = configs);
        return tasks;
    */
    return [];
  }
}
