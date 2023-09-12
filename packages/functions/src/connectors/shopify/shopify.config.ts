import {TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ShopifyType} from './shopify.connector';
import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface ShopifyAuthenticationConfig extends GrantAuthenticationConfig {
  apiSecretKey: string;
  defaultOrganizationId: string;
}

// https://partners.shopify.com/1220088/apps/3220845 under morgan.jones@powermyanalytics.com login
export const shopifyAuthenticationConfig: ShopifyAuthenticationConfig = {
  clientId: 'c81eb35c53d80d8d2979df83c82f69f2',
  clientSecret: '212b316cd7b289a91de880bf457ce851',
  tokenHost: 'https://shop_id.myshopify.com/admin/oauth/', // replace shop_id with the client value during authorization process
  tokenPath: 'access_token',
  authorizationPath: 'authorize',
  authScope: 'read_orders,read_all_orders,read_products,read_customers,read_inventory',
  apiSecretKey: '212b316cd7b289a91de880bf457ce851',
  defaultOrganizationId: '8oSVQFHbqjYU4rLALDAz',
};

export const innerQuery: TypedDictionary<ShopifyType> = {
  orders: `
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
            cartDiscountAmountSet
            {
              shopMoney
              {
                amount
              }
            }
            totalDiscountsSet 
            {
              shopMoney 
              {
                amount
              }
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
            tags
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
            subtotalLineItemsQuantity
            totalReceivedSet {
              shopMoney {
                amount
              }
            }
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
              id
              createdAt
              totalRefundedSet
              {
                shopMoney
                {
                  amount
                }
              }
            }
            `,
  line_items: `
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
            `,
  inventory: `createdAt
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
            updatedAt`,
  inventory_variations: `variants {
              edges {
                node {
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
                  }
                }
              }
            }`,
};
innerQuery.orders_and_dimensions = innerQuery.orders_dimensions = innerQuery.orders;

export const ShopifyDateFields: TypedDictionary<ShopifyType, string[]> = {
  orders: ['createdAt', 'closedAt', 'updatedAt', 'cancelledAt'],
  line_items: ['createdAt'],
  inventory: ['createdAt', 'updatedAt', 'publishedAt'],
};
