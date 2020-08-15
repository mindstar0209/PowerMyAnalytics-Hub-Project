import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {hourTime} from '../../../../shared/utils/date/date';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {ShopifyAccount, ShopifyOAuthProvider} from './shopify.oauth';
import {TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {innerQuery, ShopifyDateFields} from './shopify.config';
import {Request} from 'express';
import {SchemaItem} from '../../../../shared/types/connector';
import {Task} from '../../background/tasker/tasker';
import * as adminTypes from 'firebase-admin';
import moment = require('moment-timezone');
import {retry} from '../../utils/retry/retry';

export type ShopifyType = 'orders' | 'line_items' | 'inventory' | 'inventory_variations';

export interface ShopifyReportDataConfig extends ReportDataConfig {
  type: ShopifyType;
}

export class ShopifyConnector extends DataConnector<ShopifyAccount, ShopifyOAuthProvider, ShopifyReportDataConfig> {
  mainKey = 'shop_id';

  firstCronDays = 90;

  dateRangeSensitive = {
    orders: Infinity,
    line_items: Infinity
  };
  dateRangeInvariant = new Set<ShopifyType>(['inventory', 'inventory_variations']);
  dateRangeExclusive = new Set<ShopifyType>(['orders', 'line_items']);
  forcedCache = new Set<ShopifyType>(['orders', 'line_items','inventory', 'inventory_variations']); // All shopify reports are cached because of rate limit

  tablesPriority = ['orders', 'inventory'];
  tablesJoin = {
    line_items: {
      orders: {
        keys: ['order_id'],
      },
      inventory: {
        keys: ['product_id']
      },
      inventory_variations: {
        keys: ['product_id', 'sku'],
        extra: {
          inventory: {
            keys: ['product_id']
          }
        }
      }
    },
    inventory_variations: {
      inventory: {
        keys: ['product_id']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1mdeiD4MdcsUSKtlTUvqRAC_8egV1TlkmaAtnU748YlcvkzJORP58HzSL',
    deploymentId: 'AKfycbxV0--B1PTl6TuPsnqJ7RaZl9P09FlT7OQ7Isbq38Na3hjhkNEhypDG1wgTgoWPTKQ',
    templateId: 'ed3ae7b3-bf3b-4bb3-bfaa-cfeb68a3fcbc'
  };

  reportTypes: ShopifyType[] = ['orders', 'line_items', 'inventory', 'inventory_variations'];

  constructor() {
    super('shopify', new ShopifyOAuthProvider());
  }

  async schema(req?: Request, forceAdmin = false, ttl: number = hourTime): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin, ttl);

    if (req && 'accountSnapshot' in req) {
      const currency = (req as any).accountSnapshot.get('currency');

      this.accountSchemaCurrency(schema, [currency]);
    }

    return schema;
  }

  getConfigName(account: ShopifyAccount, config: any) {
    return account.token.shop_id; // The identifier of the store (unique shop name)
  }

  buildData(res: any[], type: ShopifyType, timezone: string) {
    const today = new Date();

    // convert date fields to the store timezone
    const dateFields = ShopifyDateFields[type];
    if (dateFields && dateFields.length > 0) {
      res.forEach(datum => {
        dateFields.forEach(f => {
          if (datum[f]) {
            datum[f] = moment.tz(datum[f], timezone).format().substr(0, 19);
          }
        });
      });
    }

    switch (type) {
      case 'inventory':
        return res.map(datum => {
          datum.date = today;
          datum.product_id = datum.id;
          delete datum.id;

          return datum;
        });
      case 'inventory_variations':
        // filter only Variants from JSONL
        return res.filter(variant => variant.__parentId).map(datum => {
          datum.date = today;
          datum.product_id = datum.__parentId;
          delete datum.__parentId;

          datum.variantTitle = datum.title;
          delete datum.title;

          return datum;
        });
      case 'orders':
        return res.map(o => {
          o.date = o.createdAt;
          o.order_id = o.id;
          delete o.id;

          o.order_discount_amount = o.cartDiscountAmountSet ? Number(o.cartDiscountAmountSet.shopMoney.amount) : 0;
          o.order_shipping_amount = o.totalShippingPriceSet ? Number(o.totalShippingPriceSet.shopMoney.amount) : 0;
          o.order_total_amount = Number(o.totalPriceSet.shopMoney.amount);
          o.order_tax_amount = Number(o.totalTaxSet.shopMoney.amount);
          delete o.cartDiscountAmountSet;
          delete o.totalShippingPriceSet;
          delete o.totalPriceSet;
          delete o.totalTaxSet;

          o.order_refunded_amount = o.refunds.map((t: any) => t.totalRefundedSet.shopMoney.amount).reduce((a: string, b: string) => Number(a) + Number(b), 0);
          delete o.refunds;

          o.tags = o.tags.join(', ');
          o.payment_method = o.paymentGatewayNames.join(', ');
          delete o.paymentGatewayNames;

          o.is_returning_customer = o.customerJourney ? o.customerJourney.customerOrderIndex > 1 : false;

          // asking about better wat to get referrer source - https://community.shopify.com/c/Shopify-APIs-SDKs/Traffic-referrer-source-via-Shopify-Admin-API-GraphiQL/m-p/675954#M45914
          o.referrer_source = 'Direct';
          if (o.customerJourney) {
            if (!o.customerJourney.lastVisit) { // lastVisit is firstVisit if you only have firstVisit
              o.customerJourney.lastVisit = o.customerJourney.firstVisit;
            }
            o.referrer_source = o.customerJourney.lastVisit.sourceType ? o.customerJourney.lastVisit.sourceType : o.customerJourney.lastVisit.source === 'direct' ? o.referrer_source : 'Unknown';
          }

          return o;
        });

      case 'line_items':
        // JSONL contains lines of Orders and separate lines for the LineItems (line item contains _parentID)
        const orderDate: Dictionary = {}; // map of order and it create date
        res.filter(line => !line.__parentId).forEach(o => {
          orderDate[o.id] = o.createdAt;
        });

        // filter only LineItems from JSONL
        return res.filter(line => line.__parentId).map(datum => {
          datum.line_item_id = datum.id;
          delete datum.id;
          datum.order_id = datum.__parentId;
          delete datum.__parentId;
          datum.date = orderDate[datum.order_id];

          datum.line_item_taxes = datum.taxLines.map((t: any) => t.priceSet.shopMoney.amount).reduce((a: string, b: string) => Number(a) + Number(b), 0);
          delete datum.taxLines;

          datum.line_item_discount = datum.totalDiscountSet.shopMoney.amount;
          delete datum.totalDiscountSet;
          datum.line_item_amount = Number(datum.originalTotalSet.shopMoney.amount);
          delete datum.originalTotalSet;

          return datum;
        });
    }
  }

  async asyncReportStatus(account: ShopifyAccount, dateRange: DateRange, config: any, reportInfo: any) {
    const query = `{
      node(id: "${reportInfo}") {
        ... on BulkOperation {
        id
        status
        errorCode
        createdAt
        completedAt
        objectCount
        fileSize
        url
        partialDataUrl
        }
      }
    }`;

    const req = await this.provider.requestReport(account.token, query);

    if (!req.node) {
      throw new UnrecoverableError('report status return as null');
    }
    const reportStatus = req.node;
    console.log('reportStatus', reportStatus);

    if (reportStatus.status === 'COMPLETED') {
      return reportStatus;
    }
    if (reportStatus.status === 'CANCELLED' || reportStatus.status === 'CANCELED') {
      throw new UnrecoverableError('Report Cancelled');
    }
    if (reportStatus.status === 'FAILED' || reportStatus.status === 'EXPIRED') {
      throw new UnrecoverableError(reportStatus.status + ' - ' + reportStatus.errorCode);
    }

    return false;
  }

  async asyncReportData(account: ShopifyAccount, dateRange: DateRange, config: ShopifyReportDataConfig, reportInfo: any, reportStatus: any) {
    if (reportStatus.status === 'COMPLETED' && !reportStatus.url) {  // done no data
      return new DataResponse([]);
    }

    const r = await fetch(reportStatus.url);
    const t = await r.text();
    const content = t.split('\n').filter(rows => Boolean(rows)).map(row => JSON.parse(row));
    console.info('done downloading');

    const report = this.buildData(content, config.type, account.timezone);

    return new DataResponse(report);
  }

  async reportData(account: ShopifyAccount, dateRange: DateRange, config: ShopifyReportDataConfig): Promise<DataResponse> {
    const timezone = account.timezone;
    const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).utc().format();
    const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).utc().format();

    let query, res;
    switch (config.type) {
      // TODO multi tables report will help here
      case 'orders':
      case 'line_items':
        query = `
     orders(query:"created_at:>'${start}' created_at:<'${end}'")
      {
        edges
        {
          node
          {
            id
            createdAt
            ${innerQuery[config.type]}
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
            ${innerQuery[config.type]}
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

    res = await this.provider.requestReport(account.token, createAsyncQuery);

    if (res.bulkOperationRunQuery.bulkOperation) {
      return new AsyncDataResponse(res.bulkOperationRunQuery.bulkOperation.id);
    } else {
      const message = res.bulkOperationRunQuery.userErrors[0].message;
      // TODO update in management...
      if (message.indexOf('A bulk operation for this app and shop is already in progress') > -1) { // only one bulk report aloud at a time
        throw new TryAgainSoonError(message);
      } else {
        throw new Error('Investigate report creation failed: ' + message);
      }
    }
  }

  // canRun(task: Task, management: any): boolean {
  //   // Shopify can only run one task of getting data.
  //   // For the first task, we increment the number of tasks
  //   // If the number of tasks is greater than 0, can't run.
  //   if (!task.auxiliary || !('async' in task.auxiliary)) {
  //     const counter = management[task.refId] || 0;
  //     return counter < 1;
  //   }
  //   return super.canRun(task, management);
  // }

  /**
   * What should happen before a task is executed, locally, in order to evaluate next tasks
   */
  localPreRun(task: Task, management: any): void {
    if (!task.auxiliary || !('async' in task.auxiliary)) {
      if(!management[task.refId]) {
        management[task.refId] = 0;
      }
      management[task.refId]++;
    }

    super.localPreRun(task, management);
  }

  async preRun(task: Task, managerRef: adminTypes.database.Reference): Promise<void> {
    if (!task.auxiliary || !('async' in task.auxiliary)) {
      const counterRef = managerRef.child(task.refId);
      const update = () => counterRef.transaction(c => (c || 0) + 1);
      await retry(update);
    }

    return super.preRun(task, managerRef);
  }

  async postRun(task: Task, managerRef: adminTypes.database.Reference, tracker?: number) {
    if (!tracker) { // If finished a task completely
      const counterRef = managerRef.child(task.refId);
      const update = () => counterRef.transaction(c => Math.max((c || 0) - 1, 0) || null);
      await retry(update);
    }
    return super.postRun(task, managerRef, tracker);
  }
}
