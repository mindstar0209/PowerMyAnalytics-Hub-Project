import fetch from 'node-fetch';
import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {ShopifyAccount} from '../shopify.account';
import {GraphQLClient} from 'graphql-request';
import {TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';
import moment from 'moment-timezone';
import {admin} from '@pma-functions/core/src/firebase';
import {FirebaseDatabase} from '@firebase/database-types';
import {wait} from '@pma/shared/utils/wait/wait';
import {md5} from 'js-md5';

export interface ShopifyRequestStatus {
  status: 'CREATED' | 'RUNNING' | 'COMPLETED' | 'CANCELLED' | 'CANCELED' | 'FAILED' | 'EXPIRED';
  url: string;
  errorCode: string;
}

export class ShopifyAPIClient {
  static rtdb: FirebaseDatabase;

  ref: admin.database.Reference = ShopifyAPIClient.rtdb.ref().child('requests').child('shopify');

  constructor(private account: ShopifyAccount) {}

  async APILockRetryTime(key: string): Promise<number> {
    return new Promise<number>(async (resolve, reject) => {
      await this.ref.child(key ?? 'shopify').transaction(lock => {
        const currentTime = Date.now();
        const maxCallsPerSec = this.account.plan_name === 'shopify_plus' ? 20 : 2;
        const callEvery = 1000 / maxCallsPerSec;
        if (!lock || currentTime - callEvery > lock.time) {
          return {time: currentTime};
        } else {
          resolve(callEvery - (currentTime - lock.time));

          return;
        }
      });
      resolve(0);
    });
  }

  private headers() {
    const token = this.account.token;

    return {
      // new users use our public app with access_token, old users use their private app with admin_api_password
      'x-shopify-access-token': token.access_token || token.admin_api_password,
    };
  }

  errorPattern = /Please try again in a couple minutes by refreshing the page/;

  private async asyncRequest(query: string): Promise<DataResponse> {
    const token = this.account.token;

    console.info('Requesting Shopify async', query);

    const graphQLClient = new GraphQLClient(`https://${token.shop_id}.myshopify.com/admin/api/2024-01/graphql.json`, {
      fetch: fetch as any, // fix for serve:functions failed with "XMLHttpRequest is not defined" -> https://github.com/prisma-labs/graphql-request/issues/399#issuecomment-1278272186
      headers: this.headers(),
    });

    try {
      return new DataResponse(await graphQLClient.request(query));
    } catch (e) {
      console.error(e);
      if (e.response?.errors === 'Unavailable Shop') {
        // 402 Payment Required
        throw new UnrecoverableError(e.response.errors);
      }
      if (e.response?.errors && e.response.errors.includes('Invalid API key')) {
        throw new httpErrors.Unauthorized(e.response.errors);
      }
      if (JSON.stringify(e).match(this.errorPattern)) {
        throw new TryAgainSoonError(); // #4379
      }
      throw new Error(JSON.stringify(e));
    }
  }

  private async request(path: string, params = {}) {
    const token = this.account.token;

    let url;
    if (path.includes('orders')) {
      // The URL changes depending on whether there is pagination.
      url = path.startsWith('https') ? path : `https://${path}?${new URLSearchParams(params)}`;
    } else {
      url = `https://${token.shop_id}${path}?${new URLSearchParams(params)}`;
    }
    console.info('Requesting Shopify', url, this.account.token, params);

    let timeToWait: any;
    do {
      const tokenHash = md5(JSON.stringify(this.account.token));
      timeToWait = await this.APILockRetryTime(tokenHash);
      await wait(timeToWait);
    } while (timeToWait);

    const res = await fetch(url, {
      headers: this.headers(),
    });

    let json: any;
    let text: any;
    try {
      text = await res.text();
      json = JSON.parse(text);
    } catch (e) {
      if (text.match(this.errorPattern)) {
        throw new TryAgainSoonError(); // #4379
      } else {
        console.error('Received error from Shopify', text);
        throw new Error(e);
      }
    }

    if ('errors' in json) {
      console.error(json);
      if (json.errors.includes('Invalid API key') || json.errors.includes('Unavailable Shop')) {
        throw new httpErrors.Unauthorized(json.errors);
      }
      throw new Error(json.errors);
    }

    // Pagination
    const extras = [];
    if (path.includes('orders')) {
      json = json.orders;
      const nextLink = res.headers.get('Link');
      if (nextLink) {
        const pattern = /<([^>]+)>;\s*rel="next"/;
        const match = nextLink.match(pattern);
        if (match) {
          const nextPage = match[1];
          console.log('In pagination');
          extras.push(new PaginationComplexResponse(nextPage));
        }
      }
    }

    return new DataResponse(json, extras);
  }

  async shop() {
    try {
      const res = await this.request('.myshopify.com/admin/api/2022-01/shop.json');
      return res.data.shop;
    } catch (e) {
      // Not Found - The base url is the shop id, not found mean the shop is no longer exists
      if (e.message.includes('Not Found')) {
        throw new httpErrors.Unauthorized(e.message);
      }
      throw e;
    }
  }

  private formatDate(date: Date) {
    return moment.tz(toShortISO(date), this.account.timezone).utc().format(); // 2022-11-21T05:00:00Z
  }

  private async createBulkOperation(query: string) {
    const asyncQuery = `mutation {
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

    const req = await this.asyncRequest(asyncQuery);
    const res = req.data;

    if (res.bulkOperationRunQuery.bulkOperation) {
      return new AsyncDataResponse(res.bulkOperationRunQuery.bulkOperation.id);
    } else {
      const message = res.bulkOperationRunQuery.userErrors[0].message;
      if (message) {
        if (message.indexOf('is already in progress') > -1 || message.indexOf('is not ready yet') > -1) {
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

  // using this method to cancel bulk operations (using manually and for testing)
  async cancelBulkOperation(reportId: string) {
    const status = (await this.bulkOperationStatus(reportId)).status;

    if (status === 'CREATED' || status === 'RUNNING') {
      // bulkId is like: "gid://shopify/BulkOperation/338607341635"
      const bulkCancelReq = await this.asyncRequest(`mutation {
      bulkOperationCancel(id: "${reportId}") {
        bulkOperation {
          id
        }
        userErrors {
          field
          message
        }
      }
    }`);
      const bulkCancel = bulkCancelReq.data;

      const errors = bulkCancel.bulkOperationCancel.userErrors;
      if (errors.length) {
        const message = errors[0].message;
        if (message !== 'A bulk operation cannot be canceled when it is completed') {
          throw new httpErrors.BadRequest(message);
        }
      }

      let afterCancelStatus;
      do {
        // cancel request is in status "CANCELING" for a while (approx 40 sec), waiting until cancel is done
        afterCancelStatus = (await this.bulkOperationStatus(reportId)).status;
      } while (afterCancelStatus !== 'CANCELED');
    }
  }

  createOrdersBulkOperation(dateRange: DateRange, innerQuery: string) {
    const start = this.formatDate(dateRange.start);
    const end = this.formatDate(dateRange.end);

    const query = `
     orders(query:"(processed_at:>'${start}' processed_at:<'${end}') OR (updated_at:>'${start}' updated_at:<'${end}')")
      {
        edges
        {
          node
          {
            id
            processedAt
            ${innerQuery}
          }
        }
      }
    `;

    return this.createBulkOperation(query);
  }

  createOrdersDimensionsBulkOperation(dateRange: DateRange) {
    const innerQuery = `
            tags
            physicalLocation {
              name
            }
            cancelledAt
            cancelReason
            paymentGatewayNames
            shippingLine
            {
              title
            }
            billingAddress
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
            billingAddressMatchesShippingAddress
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
            publication 
            {
            name
            }
            customer
            {
              id
              lastName
              firstName
              email
              tags
            }
            currencyCode
            confirmed
            closedAt
            createdAt
            customerAcceptsMarketing
            closed
            clientIp
            discountCode
            customerJourneySummary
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
            refunds
            {
              id
              createdAt
            }
            `;

    return this.createOrdersBulkOperation(dateRange, innerQuery);
  }

  createLineItemsBulkOperation(dateRange: DateRange) {
    const innerQuery = `
            shippingLines 
            {
              edges {
                node {
                  id
                  originalPriceSet {
                    shopMoney {
                      amount
                    }
                  }
                  deliveryCategory
                  discountAllocations {
                    allocatedAmountSet {
                      shopMoney {
                        amount
                      }
                    }
                  }  
                  taxLines {
                    priceSet {
                      shopMoney {
                        amount
                      }
                    }
                  }
                }
              }
            }
            lineItems
            {
              edges
              {
                node
                {
                  title
                  vendor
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
                    tags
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
                  originalUnitPriceSet {
                    shopMoney {
                      amount
                    }
                  }
                  discountAllocations {
                    allocatedAmountSet {
                      shopMoney {
                        amount
                      }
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

    return this.createOrdersBulkOperation(dateRange, innerQuery);
  }

  createProductsBulkOperation(innerQuery: string) {
    const query = `
     products
      {
        edges
        {
          node
          {
            id
            ${innerQuery}
          }
        }
      }
    `;

    return this.createBulkOperation(query);
  }

  createInventoryBulkOperation() {
    const innerQuery = `createdAt
            description
            featuredImage
            {
              originalSrc
            }
            handle
            vendor
            onlineStoreUrl
            productType
            publishedAt
            title
            status
            tags
            totalVariants
            totalInventory
            updatedAt`;

    return this.createProductsBulkOperation(innerQuery);
  }

  createInventoryVariationsBulkOperation() {
    const innerQuery = `variants {
              edges {
                node {
                  id
                  sku
                  price
                  title
                  barcode
                  inventoryQuantity
                  image {
                    originalSrc
                  }
                  inventoryItem {
                    unitCost {
                      amount
                    }
                    harmonizedSystemCode
                    countryCodeOfOrigin
                    inventoryLevels {
                      edges {
                        node {
                          location {
                            id
                            name
                            address {
                              city
                              country
                              province
                            }
                          }
                          quantities(names: "committed") {
                        quantity
                      }
                          available
                          incoming
                          updatedAt
                        }
                      }
                    }
                  }
                }
              }
            }`;

    return this.createProductsBulkOperation(innerQuery);
  }

  async bulkOperationStatus(reportId: string): Promise<ShopifyRequestStatus> {
    const query = `{
      node(id: "${reportId}") {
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

    const req = await this.asyncRequest(query);
    const res = req.data;

    if (!res.node) {
      throw new httpErrors.InternalServerError('report status return as null');
    }

    const requestStatus = res.node;
    console.log('requestStatus', requestStatus);

    if (requestStatus.errorCode === 'ACCESS_DENIED') {
      throw new UnrecoverableError(`${requestStatus.status} - ${requestStatus.errorCode}`);
    }

    return requestStatus;
  }

  async ordersAndLineItemsRequest(dateRange: DateRange, page?: string) {
    const path = this.account.token.shop_id + '.myshopify.com/admin/api/2023-10/orders.json';

    const start = this.formatDate(dateRange.start);
    const end = this.formatDate(dateRange.end);

    const params = {
      limit: 250,
      status: 'Any',
      processed_at_min: start,
      processed_at_max: end,
    };

    return await this.request(page || path, params);
  }
}
