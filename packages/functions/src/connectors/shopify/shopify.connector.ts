import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse, DateSplitComplexResponse} from '../base/data-response/data-response';
import {ShopifyAccount, ShopifyOAuthProvider} from './shopify.oauth';
import {
  AuthorizationError,
  ServerError,
  TryAgainSoonError,
  TryAgainSoonResetAuxiliaryError,
  UnrecoverableError,
} from '../../utils/errors/errors';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {innerQuery, vatNames} from './shopify.config';
import * as express from 'express';
import {Request, RequestHandler} from 'express';
import {SchemaItem} from '../../../../shared/types/connector';
import {filterGenerator, mapGenerator} from '../../utils/flat-array/flat-array';
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import * as functions from 'firebase-functions';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import * as crypto from 'crypto';
import {accountsService, emailsService, sql} from '../../services';
import * as admin from 'firebase-admin';
import {Parser as JSONParser} from 'json2csv';
import {dayTime} from '../../../../shared/utils/date/date';
import moment = require('moment-timezone');
import {escape} from 'mysql2';
import {functionsURL} from '../../firebase';

const md5 = require('js-md5');

export type ShopifyType = 'orders' | 'orders_dimensions' | 'line_items' | 'inventory' | 'inventory_variations';

export interface ShopifyReportDataConfig extends ReportDataConfig {
  type: ShopifyType;
}

const ShopifyAccountMiddleware: RequestHandler = async (req, res, next) => {
  const shopId = req.body.shop_id;
  const accountId = `shopify-${shopId}`;
  const accountSnapshot = await accountsService.accountRef(accountId).get();

  if (!accountSnapshot.exists) {
    // Shopify expect status 200 if account not found
    res.status(200).send("Account doesn't exists");
    return;
  }

  req.accountSnapshot = accountSnapshot;

  next();
};

// Verify that the webhook is coming from Shopify
const ShopifyWebhookVerificationMiddleware: RequestHandler = async (req, res, next) => {
  const hmac = req.headers['x-shopify-hmac-sha256'];
  const body = JSON.stringify(req.body);

  console.log('hmac', hmac);
  console.log('body', body);

  const provider = new ShopifyOAuthProvider();
  const hash = crypto.createHmac('sha256', provider.config.apiSecretKey).update(body).digest('base64');

  if (hash !== hmac) {
    throw new AuthorizationError();
  }

  next();
};

export class ShopifyConnector extends MigratedDataConnector<
  ShopifyAccount,
  ShopifyOAuthProvider,
  ShopifyReportDataConfig
> {
  mainKey = 'shop_id';

  firstCronDays = 90;

  dateRangeSensitive = {
    orders: Infinity,
    orders_dimensions: Infinity,
    line_items: Infinity,
  };
  dateRangeInvariant = new Set<ShopifyType>(['inventory', 'inventory_variations']);
  dateRangeExclusive = new Set<ShopifyType>(['orders', 'orders_dimensions', 'line_items']);
  forcedCache = new Set<ShopifyType>([
    'orders',
    'orders_dimensions',
    'line_items',
    'inventory',
    'inventory_variations',
  ]); // All shopify reports are cached because of rate limit
  noOverride = new Set<ShopifyType>(['orders', 'orders_dimensions', 'line_items']); // do not delete by date range, replace by key. for updated entities.

  tablesPriority = ['orders', 'orders_dimensions', 'inventory', 'inventory_variations', 'line_items'];
  tablesJoin = {
    orders: {
      orders_dimensions: {
        isUnique: true,
        keys: ['order_id'],
      },
    },
    line_items: {
      orders_dimensions: {
        isUnique: true,
        keys: ['order_id'],
      },
      inventory: {
        isUnique: true,
        keys: ['product_id'],
      },
      inventory_variations: {
        isUnique: true,
        keys: ['product_id', 'sku'],
        extra: {
          inventory: {
            isUnique: true,
            keys: ['product_id'],
          },
        },
      },
    },
    inventory_variations: {
      inventory: {
        isUnique: true,
        keys: ['product_id'],
      },
    },
  };

  tasksManagementParallelCounter = 1;
  asyncPrefix = '0000'; // Start of list

  dataStudioConfig = {
    appsScriptId: '1mdeiD4MdcsUSKtlTUvqRAC_8egV1TlkmaAtnU748YlcvkzJORP58HzSL',
    deploymentId: 'AKfycbxV0--B1PTl6TuPsnqJ7RaZl9P09FlT7OQ7Isbq38Na3hjhkNEhypDG1wgTgoWPTKQ',
    templateId: '9cf0fb91-39c3-4dfb-9e32-be46348a8d45',
  };

  reportTypes: ShopifyType[] = ['orders_dimensions', 'orders', 'line_items', 'inventory', 'inventory_variations'];

  constructor() {
    super('shopify', new ShopifyOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const currency = (req as any).accountSnapshot.get('currency');

      this.accountSchemaCurrency(schema, [currency]);
    }

    return schema;
  }

  getConfigName(account: ShopifyAccount, config: any) {
    return account.token.shop_id; // The identifier of the store (unique shop name)
  }

  // async accountConfig(account: ShopifyAccount): Promise<ConfigItem[]> {
  //   return [
  //     {
  //       type: 'SELECT_MULTIPLE',
  //       name: 'status',
  //       displayName: 'Optional - Order Fulfillment Status',
  //       helpText: 'Select the order fulfillment statuses you want to report on',
  //       options: [
  //         {label: 'Fulfilled', value: 'FULFILLED'},
  //         {label: 'Partially fulfilled', value: 'PARTIALLY_FULFILLED'},
  //         {label: 'Pending fulfillment', value: 'PENDING_FULFILLMENT'},
  //         {label: 'Unfulfilled', value: 'UNFULFILLED'},
  //         {label: 'Restocked', value: 'RESTOCKED'},
  //         {label: 'Open', value: 'OPEN'},
  //         {label: 'In progress', value: 'IN_PROGRESS'},
  //         {label: 'On hold', value: 'ON_HOLD'},
  //         {label: 'Scheduled', value: 'SCHEDULED'},
  //       ]
  //     }
  //   ];
  // }

  extractId(id: string) {
    return id.split('/')[4];
  }

  buildData(res: any[] | Generator, type: ShopifyType) {
    const today = new Date();

    switch (type) {
      case 'inventory':
        return mapGenerator(res, (datum: any) => {
          datum.date = today;
          datum.product_id = this.extractId(datum.id);
          delete datum.id;

          datum.product_tags = datum.tags.join(', ');

          return datum;
        });
      case 'inventory_variations':
        // filter only Variants from JSONL
        return mapGenerator(
          filterGenerator(res, (variant: any) => variant.__parentId),
          (datum: any) => {
            datum.date = today;
            datum.product_id = this.extractId(datum.__parentId);
            delete datum.__parentId;

            datum.variantTitle = datum.title;
            delete datum.title;

            return datum;
          }
        );
      case 'orders_dimensions':
        return mapGenerator(res, (o: any) => {
          o.date = o.processedAt;
          o.order_id = this.extractId(o.id);
          delete o.id;

          o.channel = o.publication; // channel is deprecated. use publication instead.
          delete o.publication;

          o.order_refund_created_at = undefined; // find latest refund date
          const refunds = o.refunds;
          refunds.forEach((r: any) => {
            o.order_refund_created_at =
              o.order_refund_created_at > r.createdAt ? o.order_refund_created_at : r.createdAt;
          });
          delete o.refunds;

          // order and customer tags #1879
          o.tags = o.tags.join(', ');
          if (o.customer) {
            o.customer.tags = o.customer.tags ? o.customer.tags.join(', ') : null;
            o.customerID = this.extractId(o.customer.id);
          }
          o.payment_method = o.paymentGatewayNames.join(', ');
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
        });

      case 'line_items':
        // JSONL contains lines of Orders and separate lines for the LineItems (line item contains _parentID)
        const orders: Dictionary = {}; // map of order and it create date & isOrder flag
        const data = Array.from(res);

        data
          .filter((line: any) => !line.__parentId)
          .forEach((o: any) => {
            orders[this.extractId(o.id)] = {date: o.processedAt, isOrder: 1};
          });

        // filter only LineItems from JSONL
        return mapGenerator(
          filterGenerator(data, (line: any) => line.__parentId),
          (datum: any) => {
            datum.line_item_id = this.extractId(datum.id);
            delete datum.id;
            datum.order_id = this.extractId(datum.__parentId);
            delete datum.__parentId;
            datum.date = orders[datum.order_id].date;

            datum.orders = orders[datum.order_id].isOrder;
            delete orders[datum.order_id].isOrder; // for proper order counting, only one item from the order should be counted as one.

            datum.line_item_taxes = datum.taxLines
              .map((t: any) => Number(t.priceSet.shopMoney.amount))
              .reduce((a: number, b: number) => a + b, 0);
            delete datum.taxLines;

            const discounts = datum.discountAllocations[0]
              ? Number(datum.discountAllocations[0].allocatedAmountSet.shopMoney.amount)
              : 0;
            datum.line_item_discount = -discounts; // in the UI the discounts data displayed with a negative sign
            delete datum.discountAllocations;

            const lineType = 'deliveryCategory' in datum ? 'shipping' : 'items';
            delete datum.deliveryCategory;
            switch (lineType) {
              // TODO add the title of the shipping line
              case 'shipping':
                datum.line_item_shipping = Number(datum.originalPriceSet.shopMoney.amount) + datum.line_item_discount;
                delete datum.originalPriceSet;

                datum.line_item_gross_amount = 0;
                datum.line_item_net_amount = 0;

                if (datum.line_item_shipping === 0) {
                  // free shipping
                  datum.line_item_total_amount = 0;
                  datum.line_item_discount = 0;
                } else {
                  datum.line_item_total_amount = datum.line_item_shipping + datum.line_item_taxes;
                }
                break;

              case 'items':
                if (datum.product) {
                  datum.product.id = this.extractId(datum.product.id);
                  if (datum.product.tags) {
                    datum.product.tags = datum.product.tags.join(',');
                  }
                } else {
                  // fallback for deleted products - get only title and vendor #1426
                  datum.product = {title: datum.title, vendor: datum.vendor};
                }
                delete datum.title;
                delete datum.vendor;

                datum.line_item_amount = Number(datum.originalUnitPriceSet.shopMoney.amount);
                datum.line_item_gross_amount = Number(datum.originalTotalSet.shopMoney.amount);
                delete datum.originalUnitPriceSet;
                delete datum.originalTotalSet;

                // those fields are calculate in json file
                datum.line_item_net_amount = datum.line_item_gross_amount + datum.line_item_discount;
                datum.line_item_total_amount = datum.line_item_net_amount + datum.line_item_taxes;
            }

            return datum;
          }
        );
      case 'orders':
        if (!Array.isArray(res)) {
          return [];
        } else {
          const report: any = [];
          res.map((datum: any) => {
            const onlyGiftCards = datum.line_items.every((li: any) => li.gift_card === true);
            if (onlyGiftCards) {
              report.push({
                date: datum.processed_at.substring(0, 19),
                order_id: datum.id,
                entity_id: datum.id,
                order_discount_amount: 0,
                order_total_discount_amount: 0,
                order_shipping_amount: 0,
                order_total_tip_received: 0,
                order_total_amount: 0,
                order_tax_amount: 0,
                order_refunded_amount: 0,
                order_gross_amount: 0,
                order_net_amount: 0,
                orders: 0,
              });
            } else {
              let vat: boolean,
                vatRate = 0;
              if (datum.taxes_included && datum.tax_lines.length && vatNames.includes(datum.tax_lines[0].title)) {
                vat = true;
                vatRate = datum.tax_lines[0].rate;
              }
              const discountAmount = datum.discount_codes.lenght ? Number(datum.discount_codes[0].amount) : 0; // only order level discounts
              let totalDiscountAmount = datum.total_discounts_set
                ? Number(datum.total_discounts_set.shop_money.amount) // In the UI the discount shown without the VAT value
                : 0; // #2129 order total discounts include line item level discounts
              let shippingAmount = datum.total_shipping_price_set
                ? Number(datum.total_shipping_price_set.shop_money.amount)
                : 0;
              const taxAmount = Number(datum.total_tax_set.shop_money.amount);
              const totalTipReceived = Number(datum.total_tip_received);
              let totalAmount = Number(datum.total_price_set.shop_money.amount) - totalTipReceived;
              const someGiftCards = datum.line_items.some((li: any) => li.gift_card === true);
              if (someGiftCards) {
                const giftCardAmount = datum.line_items
                  .filter((li: any) => li.gift_card === true)
                  .reduce((total: number, item: any) => total + Number(item.price_set.shop_money.amount), 0);
                totalAmount -= giftCardAmount;
              }
              const subtotalLineItemsQuantity = datum.line_items
                .filter((li: any) => li.gift_card === false)
                .reduce((total: number, item: any) => total + item.quantity, 0);

              let shippingTaxAmount = 0;
              let shippingDiscountAmount = 0;
              datum.shipping_lines.forEach((sl: any) => {
                sl.tax_lines.forEach((tl: any) => {
                  shippingTaxAmount += vat ? Number(tl.price_set.shop_money.amount) : 0;
                });
                sl.discount_allocations.forEach((da: any) => {
                  shippingDiscountAmount += Number(da.amount_set.shop_money.amount);
                });
              });
              shippingAmount = shippingAmount - shippingTaxAmount - shippingDiscountAmount;
              totalDiscountAmount = (totalDiscountAmount - shippingDiscountAmount) / (1 + vatRate);

              const grossSales = totalAmount + totalDiscountAmount - taxAmount - shippingAmount;
              const netSales = grossSales - totalDiscountAmount;

              // Order row
              report.push({
                date: datum.processed_at,
                order_id: datum.id,
                entity_id: datum.id, // required for define unique row, now that orders and refunds are in the same table.
                order_discount_amount: -discountAmount,
                order_total_discount_amount: -totalDiscountAmount,
                order_shipping_amount: shippingAmount,
                order_total_tip_received: totalTipReceived,
                order_total_amount: totalAmount,
                order_tax_amount: taxAmount,
                order_refunded_amount: 0,
                order_gross_amount: grossSales,
                order_net_amount: netSales,
                subtotalLineItemsQuantity: subtotalLineItemsQuantity,
                orders: 1,
              });

              // Return rows
              if (datum.refunds.length) {
                let refundTotalAmount,
                  itemsRefunds,
                  refundTax,
                  refundNetSales,
                  refundShipping = 0;
                datum.refunds.forEach((r: any) => {
                  itemsRefunds = r.refund_line_items
                    .map((i: any) => i.subtotal_set.shop_money.amount)
                    .reduce((a: string, b: string) => Number(a) + Number(b), 0);
                  refundTax = r.refund_line_items
                    .map((i: any) => i.total_tax_set.shop_money.amount)
                    .reduce((a: string, b: string) => Number(a) + Number(b), 0);
                  itemsRefunds -= vat ? refundTax : 0;

                  const refundsOrderAdjustments: any = {refund_discrepancy: 0, shipping_refund: 0};
                  let shippingTaxRefunds = 0;
                  r.order_adjustments.map((oa: any) => {
                    refundsOrderAdjustments[oa.kind] += Number(oa.amount_set.shop_money.amount);
                    shippingTaxRefunds += oa.tax_amount_set ? Number(oa.tax_amount_set.shop_money.amount) : 0;
                  });
                  refundShipping = refundsOrderAdjustments['shipping_refund'];
                  refundTax -= shippingTaxRefunds;

                  refundNetSales = itemsRefunds - refundsOrderAdjustments['refund_discrepancy'];
                  refundTotalAmount = refundNetSales + refundTax - refundShipping; // refundShipping have negative sign

                  report.push({
                    date: r.created_at,
                    order_id: datum.id,
                    entity_id: datum.id + '_' + r.id,
                    order_discount_amount: 0,
                    order_total_discount_amount: 0,
                    order_shipping_amount: refundShipping,
                    order_total_tip_received: 0,
                    order_total_amount: -refundTotalAmount,
                    order_tax_amount: -refundTax,
                    order_refunded_amount: -refundNetSales,
                    order_gross_amount: 0,
                    order_net_amount: -refundNetSales,
                    orders: 0,
                  });
                });
              }
            }
          });
          return report;
        }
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
      throw new ServerError('report status return as null');
    }
    const reportStatus = req.node;
    console.log('reportStatus', reportStatus);

    if (reportStatus.status === 'COMPLETED') {
      return reportStatus;
    }
    if (reportStatus.status === 'CANCELLED' || reportStatus.status === 'CANCELED') {
      throw new ServerError('Report Cancelled');
    }
    if (reportStatus.status === 'FAILED' || reportStatus.status === 'EXPIRED') {
      console.error(reportStatus.status + ' - ' + reportStatus.errorCode);
      if (reportStatus.errorCode === 'ACCESS_DENIED') {
        throw new UnrecoverableError(reportStatus.status + ' - ' + reportStatus.errorCode);
      }
      //temp fix for #3982
      if (reportStatus.errorCode === 'INTERNAL_SERVER_ERROR') {
        throw new UnrecoverableError(reportStatus.status + ' - ' + reportStatus.errorCode);
      }

      const dRange = {...dateRange, exclusive: this.dateRangeExclusive.has(config.type)};

      // Split date range, reset async
      if (canSplitDateRange(dRange)) {
        const dateRanges = equallySplitDateRange(dRange);
        console.info('Data limit reached. Splitting request by date', dateRanges);
        return new DataResponse(
          [],
          dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end, true))
        );
      }

      throw new TryAgainSoonResetAuxiliaryError();
    }

    return false;
  }

  async asyncReportData(
    account: ShopifyAccount,
    dateRange: DateRange,
    config: ShopifyReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    if (reportStatus.status === 'COMPLETED' && !reportStatus.url) {
      // done no data
      return new DataResponse([]);
    }

    const r = await fetch(reportStatus.url);
    const t = await r.text();
    const content = mapGenerator(
      t.split('\n').filter(rows => Boolean(rows)),
      (row: any) => JSON.parse(row)
    );
    console.info('done downloading');

    const report = this.buildData(content, config.type);

    return new DataResponse(report, [], account.timezone);
  }

  async reportData(account: ShopifyAccount, dateRange: DateRange, config: ShopifyReportDataConfig): Promise<any> {
    const timezone = account.timezone;
    const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).utc().format();
    const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).utc().format();

    // no live report live requests because of the bulk operations limit (only 1 at time)
    if (config.fields) {
      return new DataResponse([]);
    }

    let query;
    switch (config.type) {
      case 'orders':
        break;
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

    let ordersRes;
    switch (config.type) {
      case 'orders':
        const path = account.token.shop_id + '.myshopify.com/admin/api/2023-10/orders.json';
        const params = {
          limit: 250,
          status: 'Any',
          processed_at_min: start,
          processed_at_max: end,
        };
        ordersRes = await this.provider.restRequest(path, account.token, params);
        const report = this.buildData(ordersRes.orders, config.type);

        return new DataResponse(report, [], account.timezone);

      case 'inventory':
      case 'inventory_variations':
      case 'orders_dimensions':
      case 'line_items':
        const res = await this.provider.requestReport(account.token, createAsyncQuery);

        if (res.bulkOperationRunQuery.bulkOperation) {
          return new AsyncDataResponse(res.bulkOperationRunQuery.bulkOperation.id);
        } else {
          const message = res.bulkOperationRunQuery.userErrors[0].message;
          if (message) {
            if (message.indexOf('is already in progress') > -1) {
              // A bulk operation for this app and shop is already in progress
              throw new TryAgainSoonError(message);
            } else {
              throw new Error('Investigate report creation failed: ' + message);
            }
          } else {
            throw new Error(JSON.stringify(res.bulkOperationRunQuery));
          }
        }
    }
  }

  async bulkOperationCancel(account: ShopifyAccount, bulkId: string) {
    // bulkId is like: "gid://shopify/BulkOperation/338607341635"
    return this.provider.requestReport(
      account.token,
      `mutation {
      bulkOperationCancel(id: "${bulkId}") {
        bulkOperation {
          id
        }
        userErrors {
          field
          message
        }
      }
    }`
    );
  }

  // reportTypeFilter(type: ShopifyType, config: any): ReportFilter | null {
  //   if (!config.status) {
  //     return null;
  //   }
  //
  //    const orderTypeFilter: ReportFilter = {
  //      conditionGroups: [{
  //         includeExclude: 'include',
  //         conditions: [{
  //          field: 'displayFulfillmentStatus',
  //          operator: 'in',=
  //          value: config.status.split(',')
  //        }]
  //      }]
  //    };
  //
  //   switch (type) {
  //     case 'orders':
  //     case 'line_items':
  //       return orderTypeFilter;
  //   }
  //
  //   return null;
  // }

  // Send email to the shop owner with all client db stored orders
  async customerDataRequest(req: express.Request, res: express.Response) {
    const shopId = req.body.shop_id;

    const shopEmail = req.accountSnapshot.get('email');

    const downloadLinks: {title: string; link: string}[] = [];

    const ordersToFetch: number[] = req.body.orders_requested;
    if (ordersToFetch.length) {
      const ordersTables = [
        {table: 'shopify_orders_dimensions', title: 'Orders Dimensions'},
        {table: 'shopify_orders', title: 'Orders'},
        {table: 'shopify_line_items', title: 'Line Items'},
      ];
      const basePath = `${shopId}_${md5(ordersToFetch.join('_'))}`;

      await Promise.all(
        ordersTables.map(async t => {
          const shopifyBucket = admin.storage().bucket('shopify-customer-data');
          const file = shopifyBucket.file(`${basePath}/${t.table}.csv`);

          const data = await sql.query(
            `SELECT * From ${t.table} WHERE shop_id=${shopId} and order_id IN (${ordersToFetch.map(escape).join(',')})`
          );

          if (data.length) {
            const json2csvParser = new JSONParser({fields: Object.keys(data[0])});
            const csv = json2csvParser.parse(data);

            await file.save(csv);
            const signedURL = await file.getSignedUrl({action: 'read', expires: new Date(Date.now() + 7 * dayTime)});

            downloadLinks.push({title: t.title, link: signedURL[0]});
          }
        })
      );

      console.log('Send email to', shopEmail, Boolean(downloadLinks.length));
      const customerEmail: string = req.body.customer.email;
      if (downloadLinks.length) {
        await emailsService.sendFreeFormEmail(
          shopEmail,
          'Shopify customer data requested',
          'The requested data is ready for the customer at ' +
            customerEmail +
            '.\n' +
            '\n' +
            'Download the CSV-formatted data from the links below and send them to the customer.\n' +
            downloadLinks.map(l => `${l.title}: ${l.link}`).join('\n')
        );
      } else {
        await emailsService.sendFreeFormEmail(
          shopEmail,
          'Shopify customer data requested',
          'The requested data is ready for the customer at ' +
            customerEmail +
            '.\n' +
            "This customer doesn't have data in our database."
        );
      }
    }

    // send email to client
    res.status(200).send('');
  }

  // Redact customer orders PII fields with nulls
  async customerDataRedact(req: express.Request, res: express.Response) {
    const shopId = req.body.shop_id;

    const ordersToRedact: number[] = req.body.orders_to_redact;
    if (ordersToRedact.length) {
      // TODO also handle hidden PII fields, issue #3028 (v4)
      const SchemaReq = await fetch(`${functionsURL}connectors-shopify-schema`);
      const schema: SchemaItem[] = await SchemaReq.json();
      const PIIFields = schema
        .filter(f => f.isPII && f.tables.includes('orders_dimensions') && !f.formula)
        .map(f => f.name);

      if (PIIFields.length) {
        const PIIDictionary: Dictionary = {};
        PIIFields.forEach(f => (PIIDictionary[f] = null));
        await sql.update('shopify_orders_dimensions', PIIDictionary, {
          [this.mainKey]: shopId,
          order_id: ordersToRedact,
        });
      }
    }

    res.status(200).send('');
  }

  // Delete all shop db stored data
  async shopDataErasure(req: express.Request, res: express.Response) {
    const shopId = req.body.shop_id;
    const accountId = `shopify-${shopId}`;

    await accountsService.deleteAccount(accountId);
    for (const type of this.reportTypes) {
      if (!(type in this.childTables)) {
        // Do not run remove query for fathers of child tables
        const tableName = `${this.type}_${type}`;
        await sql.remove(tableName, {[this.mainKey]: shopId});
      }
    }

    res.status(200).send('');
  }

  // Shopify GDPR webhooks #1487 - https://shopify.dev/apps/webhooks/configuration/mandatory-webhooks
  exportWebhooks(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(pageViewMiddleware(this.type, 'webhooks', 'webhooks ' + this.title)); // Track Page View
    app.use(ShopifyWebhookVerificationMiddleware);
    app.use(ShopifyAccountMiddleware);
    app.post('/customerDataRequest', this.customerDataRequest.bind(this));
    app.post('/customerDataRedact', this.customerDataRedact.bind(this));
    app.post('/shopDataErasure', this.shopDataErasure.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exports(runTimeOpts: functions.RuntimeOptions): {[key: string]: any} {
    const exports = super.exports(runTimeOpts);
    exports.webhooks = this.exportWebhooks(runTimeOpts);

    return exports;
  }
}
