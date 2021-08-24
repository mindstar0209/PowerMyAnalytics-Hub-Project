import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';
import {TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ShopifyType} from './shopify.connector';

export type ShopifyAuthenticationConfig = CredentialsAuthenticationConfig;

export const shopifyAuthenticationConfig: ShopifyAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-'
};

export const shopifyScopes = ['read_products', 'read_orders', 'read_customers', 'read_inventory']; // scopes for our reports
export const innerQuery: TypedDictionary<ShopifyType> = {
  orders: `
            tags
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
            totalVariants
            totalInventory
            updatedAt`,
  inventory_variations: `variants {
              edges {
                node {
                  sku
                  price
                  title
                  inventoryQuantity
                  inventoryItem {
                    unitCost {
                      amount
                    }
                  }
                }
              }
            }`
};

export const ShopifyDateFields: TypedDictionary<ShopifyType, string[]> = {
  orders: ['createdAt', 'closedAt', 'updatedAt', 'cancelledAt'],
  line_items: ['createdAt'],
  inventory: ['createdAt', 'updatedAt', 'publishedAt']
};
