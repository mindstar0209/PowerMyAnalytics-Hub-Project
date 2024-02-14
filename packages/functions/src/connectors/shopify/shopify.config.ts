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
  orders_dimensions: `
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

export const ShopifyDateFields: TypedDictionary<ShopifyType, string[]> = {
  orders: ['createdAt', 'closedAt', 'updatedAt', 'cancelledAt'],
  line_items: ['createdAt'],
  inventory: ['createdAt', 'updatedAt', 'publishedAt'],
};

export const vatNames = [
  'DPH', // Czech Republic, Slovakia
  'DDV', // Slovenia
  'FPA', // Cyprus
  'IVA', // Italy, Portugal, Spain
  'MOMS', // Denmark, Sweden
  'PDV', // Croatia
  'PVM', // Lithuania
  'PVN', // Latvia
  'UST', // Germany
  'ALV', // Finland
  'BTW', // Belgium, Netherlands
  'VAT', // Aland Islands, Albania, Andorra, Armenia, Bosnia And Herzegovina, Faroe Islands, Georgia, Gibraltar, Greenland, Guernsey, Iceland, Isle Of Man, Kosovo, Liechtenstein, Mayotte, Moldova, Republic of, Monaco, Montenegro, North Macedonia, Norway, Serbia',
  'GST', // Australia, Canada, Jersey, New Zealand
  'AT VAT', // Austria
  'BE TVA', // Belgium
  'BG VAT', // Bulgaria
  'HR VAT', // Croatia
  'CY VAT', // Cyprus
  'CZ VAT', // Czech Republic
  'DK MOMS', // Denmark
  'EE VAT', // Estonia
  'FI ALV', // Finland
  'FR TVA', // France
  'DE MWST', // Germany
  'GR VAT', // Greece
  'TVA', // Guadeloupe, France, Luxembourg, Romania
  'TAX', // Holy See (Vatican City State), Rest of World, Reunion, San Marino, Svalbard And Jan Mayen
  'HU VAT', // Hungary
  'IE VAT', // Ireland
  'IT IVA', // Italy
  'LV VAT', // Latvia
  'LT VAT', // Lithuania
  'LU VAT', // Luxembourg
  'MT VAT', // Malta
  'NL BTW', // Netherlands
  'PL VAT', // Poland
  'PT VAT', // Portugal
  'RO VAT', // Romania
  'SK VAT', // Slovakia
  'SI VAT', // Slovenia
  'ES IVA', // Spain
  'SE MOMS', // Sweden
  'MWST', // Switzerland, Austria, Germany
  'KDV', // Turkey
  'GB VAT', // United Kingdom
  'FEDERAL TAX', // United States
];
