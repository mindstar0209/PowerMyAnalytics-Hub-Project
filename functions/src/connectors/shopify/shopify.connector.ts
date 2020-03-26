import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {ShopifyAccount, ShopifyOAuthProvider} from './shopify.oauth';
import {TryAgainSoonError, UnrecoverableError} from '../../utils/errors/errors';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

type ShopifyType = 'orders' | 'line_items' | 'inventory';

export interface ShopifyReportDataConfig extends ReportDataConfig {
  type: ShopifyType;
}

export class ShopifyConnector extends DataConnector<ShopifyAccount, ShopifyOAuthProvider, ShopifyReportDataConfig> {
  mainKey = 'shop_id';

  lifetimeReporting: any = {
    inventory: ['date', ['product_id']]
  };

  dateRangeExclusive = new Set<ShopifyType>(['orders', 'line_items']);

  tablesJoin = {
    orders: {
      inventory: {
        keys: ['product_id']
      }
    },
    line_items: {
      orders: {
        keys: ['order_id'],
        extra: {
          inventory: {
            keys: ['product_id']
          }
        }
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1mdeiD4MdcsUSKtlTUvqRAC_8egV1TlkmaAtnU748YlcvkzJORP58HzSL',
    deploymentId: 'AKfycbwR8jy5ilri4LENMrSIXPfc6rN7UNs4KXU4NfkAQISnY0XyAhFa3-CAFVz7GtOwOvg', // TODO
    templateId: '1jYGZCvii6-DmOZ5OgW8Ib-FB6L0WFZSN' // TODO
  };

  reportTypes: ShopifyType[] = ['orders', 'line_items', 'inventory'];

  constructor() {
    super('shopify', new ShopifyOAuthProvider());
  }

  buildData(res: any[], type: ShopifyType) {
    const today = new Date();

    switch (type) {
      case 'inventory':
        return res.map(datum => {
          datum.date = today;
          datum.product_id = datum.id;
          delete datum.id;

          return datum;
        });
      case 'orders':
        return res.map(o => {
          o.date = o.createdAt;
          o.order_id = o.id;
          delete o.id;

          o.order_discount_amount = o.cartDiscountAmountSet ? Number(o.cartDiscountAmountSet.shopMoney.amount) : 0;
          o.order_shipping_amount = Number(o.totalShippingPriceSet.shopMoney.amount);
          o.order_total_amount = Number(o.totalPriceSet.shopMoney.amount);
          o.order_taxes = Number(o.totalTaxSet.shopMoney.amount);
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
              o.customerJourney.lastVisit = o.customerJourney.firstVisit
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
      currentBulkOperation {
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
    }`;

    const req = await this.provider.requestReport(account.token, query);

    const reportStatus = req.currentBulkOperation;
    if (reportStatus.status === 'COMPLETED') {
      return reportStatus;
    }
    if (reportStatus.status === 'CANCELLED') {
      throw new UnrecoverableError('Report Cancelled');
    }

    return false;
  }

  async asyncReportData(account: ShopifyAccount, dateRange: DateRange, config: ShopifyReportDataConfig, reportInfo: any, reportStatus: any) {
    if (reportInfo.status === 'COMPLETED' && !reportStatus.url) {  // done no data
      return new DataResponse([]);
    }

    const r = await fetch(reportStatus.url);
    const t = await r.text();
    const content = t.split('\n').filter(rows => Boolean(rows)).map(row => JSON.parse(row));
    console.info('done downloading');

    const report = this.buildData(content, config.type);

    return new DataResponse(report);
  }

  async reportData(account: ShopifyAccount, dateRange: DateRange, config: ShopifyReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    // no live report live requests because of the calls limit
    if (config.fields) {
      return new DataResponse([]);
    }

    let query, innerQuery, res;
    switch (config.type) {
      case 'orders':
      case 'line_items':
        switch (config.type) {
          case 'orders':
            innerQuery = `
            tags
            cancelledAt
            cancelReason
            paymentGatewayNames
            shippingLine
            {
              title
            }
            shippingAddress
            {
              address1
              address2
              city
              zip
              provinceCode
              province
              phone
              name
              formattedArea
              countryCodeV2
              countryCode
              country
              company
            }
            cartDiscountAmountSet
            {
              shopMoney
              {
                amount
              }
            }
            channel
            {
              name
            }
            customer
            {
              lastName
              firstName
              email
            }
            currencyCode
            confirmed
            closedAt
            customerAcceptsMarketing
            closed
            clientIp
            discountCode
            customerJourney
            {
              customerOrderIndex
              firstVisit
              {
                source
                sourceType
                utmParameters
                {
                  campaign
                  content
                  medium
                  source
                  term
                }
                referrerUrl
                referralCode
                landingPage
              }
              lastVisit
              {
                source
                sourceType
                utmParameters
                {
                  campaign
                  content
                  medium
                  source
                  term
                }
                referrerUrl
                referralCode
                landingPage
              }
            }
            displayFinancialStatus
            displayFulfillmentStatus
            email
            fulfillable
            hasTimelineComment
            fullyPaid
            name
            note
            riskLevel
            restockable
            requiresShipping
            refundable
            presentmentCurrencyCode
            unpaid
            updatedAt
            totalPriceSet
            {
              shopMoney
              {
                amount
              }
            }
            totalShippingPriceSet
            {
              shopMoney
              {
                amount
              }
            }
            totalTaxSet 
            {
              shopMoney 
              {
               amount
              }
            }
            refunds
            {
              totalRefundedSet
              {
                shopMoney
                {
                  amount
                }
              }
            }
            `;
            break;
          case 'line_items':
            innerQuery = `
            lineItems
            {
              edges
              {
                node
                {
                  fulfillmentStatus
                  requiresShipping
                  taxable
                  quantity
                  refundableQuantity
                  product
                  {
                    id
                    title
                    vendor
                    productType
                  }
                  unfulfilledQuantity
                  sku
                  id
                  originalTotalSet
                  {
                    shopMoney
                    {
                      amount
                    }
                  }
                  totalDiscountSet
                  {
                    shopMoney
                    {
                      amount
                    }
                  }
                  taxLines
                  {
                    title
                    priceSet
                    {
                      shopMoney
                      {
                        amount
                      }
                    }
                  }
                }
              }
            }
            `;
            break;
        }

        query = `
     orders(query:"created_at:>${start} created_at:<${end}")
      {
        edges
        {
          node
          {
            id
            createdAt
            ${innerQuery}
          }
        }
      }
    `;
        break;
      case 'inventory':
        query = `
     products
      {
        edges
        {
          node
          {
            createdAt
            description
            featuredImage
            {
              originalSrc
            }
            handle
            id
            onlineStoreUrl
            productType
            publishedAt
            title
            totalInventory
            updatedAt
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
        throw new Error('Investigate report creation failed: ' + message)
      }
    }
  }
}
