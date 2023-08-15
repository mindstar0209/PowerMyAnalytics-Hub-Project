import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export const clientId = 'amzn1.application-oa2-client.6ab03c81472c47f691f0f56b3eeb032e';

export interface AmazonMWSMarketplace {
  id: string;
  name: string;
  region: 'na' | 'eu' | 'fe';
  format: string;
  apiUrl: string;
  sales_channel?: string;
  unSupportedReports?: Set<string>;
  supportSponsoredDisplayAds: boolean;
}

// async reports section
export const amazonMWSReportTypeName: Dictionary<string> = {
  orders: 'GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_GENERAL',
  inventory: 'GET_MERCHANT_LISTINGS_DATA',
  estimated_fee: 'GET_REFERRAL_FEE_PREVIEW_REPORT',
  inventory_FBA: 'GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA',
  estimated_fee_FBA: 'GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA',
  returns: 'GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE',
  reimb: 'GET_FBA_REIMBURSEMENTS_DATA',
  returns_FBA: 'GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA',
  feedback: 'GET_SELLER_FEEDBACK_DATA',
  inventory_events_FBA: 'GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA',
  excess_inventory_FBA: 'GET_FBA_INVENTORY_PLANNING_DATA', // retrieve the newest snapshot date, this report is now combine the age_FBA and excess_inventory_FBA reports #3239
};

export const amazonMWSMarketplaces: Dictionary<AmazonMWSMarketplace> = {
  ATVPDKIKX0DER: {
    id: 'ATVPDKIKX0DER',
    name: 'United States',
    region: 'na',
    format: 'XXYY-MM-DD',
    sales_channel: 'Amazon.com',
    apiUrl: 'mws.amazonservices.com',
    supportSponsoredDisplayAds: true,
  },
  A2EUQ1WTGCTBG2: {
    id: 'A2EUQ1WTGCTBG2',
    name: 'Canada',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.ca',
    sales_channel: 'Amazon.ca',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1AM78C64UM0Y8: {
    id: 'A1AM78C64UM0Y8',
    name: 'Mexico',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.mx',
    sales_channel: 'Amazon.com.mx',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A2Q3Y263D00KWC: {
    id: 'A2Q3Y263D00KWC',
    name: 'Brazil',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1F83G8C2ARO7P: {
    id: 'A1F83G8C2ARO7P',
    name: 'United Kingdom',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.co.uk',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1PA6795UKMFR9: {
    id: 'A1PA6795UKMFR9',
    name: 'Germany',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.de',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A13V1IB3VIYZZH: {
    id: 'A13V1IB3VIYZZH',
    name: 'France',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.fr',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1RKKUPIHCS9HS: {
    id: 'A1RKKUPIHCS9HS',
    name: 'Spain',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.es',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  APJ6JRA9NG5V4: {
    id: 'APJ6JRA9NG5V4',
    name: 'Italy',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.it',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1805IZSGTT6HS: {
    id: 'A1805IZSGTT6HS',
    name: 'Netherlands',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.nl',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A21TJRUUN4KGV: {
    id: 'A21TJRUUN4KGV',
    name: 'India',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws.amazonservices.in',
    sales_channel: 'Amazon.in',
    supportSponsoredDisplayAds: true,
  },
  A33AVAJ2PDY3EV: {
    id: 'A33AVAJ2PDY3EV',
    name: 'Turkey',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
  A39IBJ37TRP1C6: {
    id: 'A39IBJ37TRP1C6',
    name: 'Australia',
    region: 'fe',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.au',
    sales_channel: 'Amazon.com.au',
    unSupportedReports: new Set(['excess_inventory_FBA', 'estimated_fee_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A1VC38T7YXB528: {
    id: 'A1VC38T7YXB528',
    name: 'Japan',
    region: 'fe',
    format: 'XXMM-DD-YY', // for example, 20/06/19 as 2020-06-19
    apiUrl: 'mws.amazonservices.jp',
    unSupportedReports: new Set(['estimated_fee_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A2VIGQ35RCS4UG: {
    id: 'A2VIGQ35RCS4UG',
    name: 'United Arab Emirates',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws.amazonservices.ae',
    sales_channel: 'Amazon.ae',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: true,
  },
  A19VAU5U5O7RUS: {
    id: 'A19VAU5U5O7RUS',
    name: 'Singapore',
    region: 'fe',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-fe.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA', 'estimated_fee_FBA']),
    supportSponsoredDisplayAds: false,
  },
  A2NODRKZP88ZB9: {
    id: 'A2NODRKZP88ZB9',
    name: 'Sweden',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.se',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
  A1C3SOZRARQ6R3: {
    id: 'A1C3SOZRARQ6R3',
    name: 'Poland',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.pl',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
  AMEN7PMS3EDWL: {
    id: 'AMEN7PMS3EDWL',
    name: 'Belgium',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.be',
    unSupportedReports: new Set(['excess_inventory_FBA']),
    supportSponsoredDisplayAds: false,
  },
};

// Preserve legacy fields names -> API new names (GET_FBA_INVENTORY_PLANNING_DATA replace both age report and excess inventory report)
export const amazonMWSFieldsLegacyToAPI: Dictionary<string> = {
  total_quantity_sellable: 'available',
  qty_with_removals_in_progress: 'pending-removal-quantity',
  units_shipped_last_7_days: 'units-shipped-t7',
  units_shipped_last_30_days: 'units-shipped-t30',
  units_shipped_last_60_days: 'units-shipped-t60',
  units_shipped_last_90_days: 'units-shipped-t90',
  lowest_price_includes_shipping: 'lowest-price-new-plus-shipping',
  estimated_excess: 'estimated-excess-quantity',
  buybox_price: 'featuredoffer-price',
};
