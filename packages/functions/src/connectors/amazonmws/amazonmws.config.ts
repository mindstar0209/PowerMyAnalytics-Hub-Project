import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface AmazonMWSAuthenticationConfig extends GrantAuthenticationConfig {
  application_id: string;
  aws_access_key_id: string;
  aws_secret_access_key: string;
  aws_selling_partner_role: string;
  developerId: string;
  pmaKeys: Dictionary<{id: string; secret: string}>;
}

// https://sellercentral.amazon.com/sellingpartner/developerconsole/ref=xx_DevCon_dnav_xx (under contactus@powermyanalytics.com login)
export const amazonmwsAuthenticationConfig: AmazonMWSAuthenticationConfig = {
  clientId: 'amzn1.application-oa2-client.6ab03c81472c47f691f0f56b3eeb032e',
  clientSecret: 'amzn1.oa2-cs.v1.7c02d1add665e77bec43973e8435ab7223024a757d51bb45902c37c69c36e763',
  tokenHost: 'https://api.amazon.com',
  tokenPath: '/auth/o2/token',
  authorizationHost: 'https://sellercentral.amazon.com',
  authorizationPath: '/apps/authorize/consent',
  application_id: 'amzn1.sp.solution.02320ae3-67cb-455b-ac17-7015e9c88e01',
  aws_access_key_id: 'AKIAQMI26I5PM3AOTZOK',
  aws_secret_access_key: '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',
  aws_selling_partner_role: 'arn:aws:iam::026363184990:role/SellingPartnerAPIRole',
  developerId: '151156438640',
  pmaKeys: {
    // region to PMA access key and secret
    na: {
      id: 'AKIAJN5QEWFQKMCFSS6A',
      secret: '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',
    },
    eu: {
      id: 'AKIAIP5EJMXICKTTPGFA',
      secret: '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',
    },
    fe: {
      id: 'AKIAJ4RV6PKEAZJAXMCQ',
      secret: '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',
    },
  },
};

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
  sales_and_traffic: 'GET_SALES_AND_TRAFFIC_REPORT',
};

// marketplace to region and apiURL
// Warning when adding new marketplace, please also deploy tasker - queries is affected by this which affect creating relevant tasks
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

export const amazonMWSReturnReason: Dictionary<string> = {
  UNKNOWN_OTHER_REASON: 'Other reason',
  'CR-ORDERED_WRONG_ITEM': 'Accidental order',
  'CR-FOUND_BETTER_PRICE': 'Better price available',
  'CR-NO_REASON_GIVEN': 'No reason given',
  'CR-QUALITY_UNACCEPTABLE': '"Performance or quality not adequate',
  'CR-NOT_COMPATIBLE': 'Incompatible or not useful for intended purpose',
  'CR-DAMAGED_BY_FC': 'Damaged due to inappropriate packaging',
  ACTIVATION_FAILURE: 'Activation failure',
  POOR_SERVICE_COVERAGE: 'Poor service coverage',
  SERVICE_PACKAGE_NOT_AS_NEEDED: 'Service package not as needed',
  NUMBER_PORTING_ISSUES: 'Number porting issues',
  'CR-MISSED_ESTIMATED_DELIVERY': 'Missed estimated delivery date',
  'CR-MISSING_ITEM_IN_SET': 'Missing item in the set',
  'CR-MISSING_PARTS': 'Missing parts or accessories',
  'CR-DAMAGED_BY_CARRIER': 'Damaged during shipping',
  'CR-SWITCHEROO': 'Different from what was ordered',
  'CR-DEFECTIVE': 'Defective/Does not work properly',
  'CR-EXTRA_ITEM': 'Arrived in addition to what was ordered',
  'CR-UNWANTED_ITEM': 'No longer needed/wanted',
  'CR-WARRANTY': 'Defect emerged after use',
  'CR-RECALL': 'Recall',
  NOT_COMPATIBLE_WITH_PHONE: 'Not compatible with my phone',
  NOT_COMPATIBLE_WITH_SERVICE: 'Not compatible with my service',
  REBATE_ELIGIBILITY: 'Rebate eligibility issue',
  CARRIER_BILL_NOT_AS_EXPECTED: 'Carrier bill not as expected',
  CARRIER_SWITCHING_COST: 'Current carrier switching cost (termination fee)',
  'CR-UNAUTHORIZED_PURCHASE': 'Unauthorized purchase',
  'SR-CANCEL': 'SUBSCRIPTION-RETURN-CANCEL',
  'SR-SINGLE_ISSUE': 'SUBSCRIPTION-RETURN-SINGLE_ISSUE',
  'SR-OTHER': 'SUBSCRIPTION-RETURN-OTHER',
  PRODUCT_NOT_ITALIAN: 'Product or Manual is not in Italian',
  PRODUCT_NOT_SPANISH: 'Product or Manual is not in Spanish',
  'RECYCLE-LEGAL-COMP': 'RECYCLE-LEGAL-COMPLIANCE',
  'AR-NO_REASON_GIVEN': 'ASSOCIATE-RETURN-NO_REASON_GIVEN',
  'AR-EXECUTION_ERROR': 'ASSOCIATE-RETURN-EXECUTION_ERROR',
  'AR-CUSTOMER_ERROR': 'ASSOCIATE-RETURN-CUSTOMER_ERROR',
  'UND-INSUFFICIENT_ADDRESS': 'Insufficient or incorrect address',
  'UND-FAILED_DELIVERY_ATTEMPTS': 'Failed Delivery Attempts',
  'UND-REFUSED': 'Refused',
  'UND-UNKNOWN': 'Unknown Reason',
  'UND-UNCLAIMED': 'Unclaimed',
  'UND-MISSORT': 'Missort',
  'UND-MISSING-LABEL': 'Missing Label',
  'AMZ-PG-APP-TOO-SMALL': 'Too small',
  'AMZ-PG-APP-TOO-LARGE': 'Too large',
  'AMZ-PG-APP-STYLE': 'Style not as expected',
  'AMZ-PG-MISORDERED': 'Ordered wrong style/size/color',
  'AMZ-PG-BAD-DESC': 'Different from website description',
  DID_NOT_LIKE_FABRIC: "Didn't like fabric",
  DID_NOT_LIKE_COLOR: 'Did not like color',
  'AMZ-PG-WJ-TOO-SMALL': 'Wrong size: too small/short',
  'AMZ-PG-WJ-TOO-LARGE': 'Wrong size: too large/long',
  'AMZ-PG-WJ-BATTERY': 'Dead battery/does not work',
  'AMZ-PG-WJ-NO-DOCS': 'Missing paperwork/manual/warrantee',
  'AMZ-PG-WJ-BAD-CLASP': 'Broken or malfunctioning clasp',
  'AMZ-PG-WJ-LOOSE-STONE': 'Missing or loose stone',
  'AMZ-PG-WJ-NO-CERT': 'Missing promised certification',
  'AMZ-PG-WJ-TARNISHED': 'Tarnished/unacceptable condition',
  'CR-GIFT_RETURN': 'Gift Return',
  'CR-UNKNOWN_OTHER_REASON_M1K': 'Other reason',
  FLOWER_QUALITY: 'Flower Quality',
  LEFT_ON_PREMISES: 'Left on Premises',
  WINE: 'Wine Return',
  'PRE-ADVISED': 'Pre Advised',
  WRONG_SIZE: 'Wrong Size',
  POOR_FIT: "Item doesn't fit",
  WRONG_COLOUR: 'Item is the wrong color',
  BROKEN: 'Broken',
  ELECTRICAL_FAULT: 'Electrical Fault',
  FLOWER_DAMAGE: 'Flower Damage',
  POOR_PRESENTATION: 'Poor Presentation',
  NOT_AS_PHOTO: 'Item not as shown by photo on website',
  ORDERED_TWO: 'Ordered two',
  NOT_AS_EXPECTED: 'Not as expected',
  NOT_AS_ORDERED: 'Not as ordered',
  DUPLICATE_ORDER: 'Customer ordered duplicate items',
  WRONG_ITEM_ORDERED: 'Wrong Item Ordered',
  NEVER_ARRIVED: 'Item never arrived',
  NEVER_DISPATCHED: 'Never Dispatched',
  SHOE_HALF_SIZE_LARGE: 'Shoe is a half size too large',
  SHOE_HALF_SIZE_SMALL: 'Shoe is a half size too small',
  SHOE_FULL_SIZE_LARGE: 'Shoe is a full size too large',
  SHOE_FULL_SIZE_SMALL: 'Shoe is a full size too small',
  SHOE_TOO_WIDE: 'Shoe is too wide',
  SHOE_TOO_NARROW: 'Shoe is too narrow',
  TOO_SMALL_EXCHANGE: 'Too small/short (exchange)',
  TOO_LARGE_EXCHANGE: 'Too large/long (exchange)',
  DO_NOT_LIKE_STYLE: 'Do not like style (exchange)',
  BOOT_SHAFT_POOR_FIT: 'Boot shaft poor fit',
  SHOE_ARCH_POOR_FIT: 'Shoe arch does not fit',
  WRONG_MATERIAL: 'Item is of the wrong material',
  NOT_COMFORTABLE: 'Shoe is uncomfortable',
  PART_NOT_COMPATIBLE: 'Part not compatible with existing system',
  EXCESSIVE_INSTALLATION: 'Excessive Installation/Did not Install',
  RENTAL_RETURN: 'Done with my rental',
  'TA-CR-DEFECTIVE': 'Defective/Does not work properly',
  'TA-CR-NOT_AS_PICTURED': 'Different from website description',
  'TA-CR-QUALITY': 'Performance or quality not adequate',
  'TA-CR-FABRIC': 'Fabric not as expected',
  'TA-CR-NO_LONGER_WANTED': 'No longer needed/wanted',
  'TA-CR-TOO_LARGE': 'Too large',
  'TA-CR-TOO_SMALL': 'Too small',
  'TA-CR-TOO_LONG': 'Too long',
  'TA-CR-TOO_SHORT': 'Too short',
  'TA-CR-ARRIVED_TOO_LATE': 'Arrived too late',
  'TA-CR-OTHER': 'Other reason',
  'TA-CR-WRONG_ITEM_SENT': 'Different from what was ordered',
  'TA-CR-FOUND_BETTER_PRICES': 'Better price available',
  'TA-CR-NOT_COMPATIBLE': 'Product is not fully compatible with my existing system.',
  'TA-CR-MISSING_PARTS': 'Product is missing parts/accessories.',
  'TA-CR-DAMAGED_ON_ARRIVAL': 'Damaged upon arrival',
  'TA-CR-ADDITIONAL_ITEM': 'Arrived in addition to what was ordered',
  'TA-UND-REFUSED': 'Customer refused delivery',
  'TA-UND-NO_ANSWER': 'Return to sender - no answer',
  'TA-UND-BAD_ADDRESS': 'Return to sender - bad address',
  'TA-UND-BY_CUSTOMER': 'Return to sender - by customer',
};

export const amazonMWSInventoryDictionary: Dictionary<string> = {
  'ASIN 1': 'asin1',
  ASIN1: 'asin1',

  // Spanish
  'Título del producto': 'item_name',
  'Descripción del producto': 'item_description',
  'Identificador del listing': 'listing_id',
  'SKU del vendedor': 'seller_sku',
  Precio: 'price',
  Cantidad: 'quantity',
  'Fecha de creación': 'open_date',
  'Columna en desuso': 'column_in_use', // not in regular report
  'Producto para vender': 'item_is_marketplace',
  'Tipo de identificador de producto': 'product_id_type',
  'Nota sobre el producto': 'item_note',
  'Estado del producto': 'item_condition',
  'Envío internacional': 'will_ship_internationally',
  'Envío urgente': 'expedited_shipping',
  'Identificador del producto': 'product_id',
  'Añadir o eliminar': 'add_delete',
  'Agregar o eliminar': 'add_delete',
  'Cantidad pendiente': 'pending_quantity',
  'Canal de gestión logística': 'fulfillment_channel',
  'Precio de negocio': 'Business_Price',
  'Tipo de precio por cantidad': 'commercial_price',
  'Precio comercial': 'Quantity_Price_Type',
  'Límite inferior 1 por cantidad': 'Quantity_Lower_Bound_1',
  'Vínculo a precio menor por cantidad 1': 'Link_To_Lower_Bound_Per_Quantity_1', // TODO not amazon name, change when got the English one
  'Precio 1 por cantidad': 'Quantity_Price_1',
  'Precio por cantidad 1': 'Quantity_Price_1',
  'Límite inferior 2 por cantidad': 'Quantity_Lower_Bound_2',
  'Vínculo a precio menor por cantidad 2': 'Link_To_Lower_Bound_Per_Quantity_2', // TODO not amazon name, change when got the English one
  'Precio 2 por cantidad': 'Quantity_Price_2',
  'Precio por cantidad 2': 'Quantity_Price_2',
  'Límite inferior 3 por cantidad': 'Quantity_Lower_Bound_3',
  'Vínculo a precio menor por cantidad 3': 'Link_To_Lower_Bound_Per_Quantity_3', // TODO not amazon name, change when got the English one
  'Precio 3 por cantidad': 'Quantity_Price_3',
  'Precio por cantidad 3': 'Quantity_Price_3',
  'Límite inferior 4 por cantidad': 'Quantity_Lower_Bound_4',
  'Vínculo a precio menor por cantidad 4': 'Link_To_Lower_Bound_Per_Quantity_4', // TODO not amazon name, change when got the English one
  'Precio 4 por cantidad': 'Quantity_Price_4',
  'Precio por cantidad 4': 'Quantity_Price_4',
  'Límite inferior 5 por cantidad': 'Quantity_Lower_Bound_5',
  'Vínculo a precio menor por cantidad 5': 'Link_To_Lower_Bound_Per_Quantity_5', // TODO not amazon name, change when got the English one
  'Precio 5 por cantidad': 'Quantity_Price_5',
  'Precio por cantidad 5': 'Quantity_Price_5',
  'merchant-shipping-group': 'merchant_shipping_group',
  'Tipo de precio progresivo': 'Progressive_Price_Type',
  'Límite inferior progresivo 1': 'lower_limit_progressive_1', // TODO not amazon name, change when got the English one
  'Precio progresivo 1': 'price_progressive_1', // TODO not amazon name, change when got the English one
  'Límite inferior progresivo 2': 'lower_limit_progressive_2', // TODO not amazon name, change when got the English one
  'Precio progresivo 2': 'price_progressive_2', // TODO not amazon name, change when got the English one
  'Límite inferior progresivo 3': 'lower_limit_progressive_3', // TODO not amazon name, change when got the English one
  'Precio progresivo 3': 'price_progressive_3', // TODO not amazon name, change when got the English one
  'Cantidad de pedido mínima': 'minimum_order_quantity', // TODO not amazon name, change when got the English one
  'Vender las unidades restantes': 'sell_the_rest', // TODO not amazon name, change when got the English one
  'Vender el resto': 'sell_the_rest', // TODO not amazon name, change when got the English one

  // German
  Artikelbezeichnung: 'item_name',
  Artikelbeschreibung: 'item_description',
  Angebotsnummer: 'listing_id',
  'Händler SKU': 'seller_sku',
  'Händler-SKU': 'seller_sku',
  Preis: 'price',
  Menge: 'quantity',
  Erstellungsdatum: 'open_date',
  'Artikel ist Marketplace-Angebot': 'item_is_marketplace',
  'Produkt-ID-Typ': 'product_id_type',
  'Anmerkung zum Artikel': 'item_note',
  Artikelzustand: 'item_condition',
  'Internationaler Versand': 'will_ship_internationally',
  Expressversand: 'expedited_shipping',
  'Produkt-ID': 'product_id',
  'hinzufügen-löschen': 'add_delete',
  'Anzahl Bestellungen': 'pending_quantity',
  Versender: 'fulfillment_channel',
  Geschäftspreis: 'Business_Price',
  'Menge Preis Typ': 'Quantity_Price_Type',
  'Menge Untere Grenze 1': 'Quantity_Lower_Bound_1',
  'Menge Preis 1': 'Quantity_Price_1',
  'Menge Untere Grenze 2': 'Quantity_Lower_Bound_2',
  'Menge Preis 2': 'Quantity_Price_2',
  'Menge Untere Grenze 3': 'Quantity_Lower_Bound_3',
  'Menge Preis 3': 'Quantity_Price_3',
  'Menge Untere Grenze 4': 'Quantity_Lower_Bound_4',
  'Menge Preis 4': 'Quantity_Price_4',
  'Menge Untere Grenze 5': 'Quantity_Lower_Bound_5',
  'Menge Preis 5': 'Quantity_Price_5',
  Händlerversandgruppe: 'merchant_shipping_group',
  'Preis mit kumulativem Rabatt-Typ': 'Progressive_Price_Type',
  'Preis mit kumulativem Rabatt 1': 'lower_limit_progressive_1', // TODO not amazon name, change when got the English one
  'Progressive Untergrenze 1': 'price_progressive_1', // TODO not amazon name, change when got the English one
  'Preis mit kumulativem Rabatt 2': 'lower_limit_progressive_2', // TODO not amazon name, change when got the English one
  'Progressive Untergrenze 2': 'price_progressive_2', // TODO not amazon name, change when got the English one
  'Preis mit kumulativem Rabatt 3': 'lower_limit_progressive_3', // TODO not amazon name, change when got the English one
  'Progressive Untergrenze 3': 'price_progressive_3', // TODO not amazon name, change when got the English one
  Mindestbestellmenge: 'minimum_order_quantity', // TODO not amazon name, change when got the English one
  'Restposten verkaufen': 'sell_the_rest', // TODO not amazon name, change when got the English one

  // French
  'nom-produit': 'item_name',
  'description-article': 'item_description',
  'id-offre': 'listing_id',
  'sku-vendeur': 'seller_sku',
  prix: 'price',
  quantité: 'quantity',
  'date-ouverture': 'open_date',
  'article-est-marketplace': 'item_is_marketplace',
  'type-id-produit': 'product_id_type',
  'note état article': 'item_note',
  'note-état-article': 'item_note',
  'état-produit': 'item_condition',
  'expédition-international': 'will_ship_internationally',
  'livraison-express': 'expedited_shipping',
  'id-produit': 'product_id',
  'quantit-attente': 'pending_quantity',
  'quantité-attente': 'pending_quantity',
  'canal-traitement': 'fulfillment_channel',
  'Prix professionnel': 'Business_Price',
  'Type de prix selon la quantité': 'Quantity_Price_Type',
  'Lié la quantité basse 1': 'Quantity_Lower_Bound_1',
  'Lié à la quantité basse 1': 'Quantity_Lower_Bound_1',
  'Prix selon la quantité 1': 'Quantity_Price_1',
  'Lié la quantité basse 2': 'Quantity_Lower_Bound_2',
  'Lié à la quantité basse 2': 'Quantity_Lower_Bound_2',
  'Prix selon la quantité 2': 'Quantity_Price_2',
  'Lié à la quantité basse 3': 'Quantity_Lower_Bound_3',
  'Prix selon la quantité 3': 'Quantity_Price_3',
  'Lié à la quantité basse 4': 'Quantity_Lower_Bound_4',
  'Prix selon la quantité 4': 'Quantity_Price_4',
  'Lié à la quantité basse 5': 'Quantity_Lower_Bound_5',
  'Prix selon la quantité 5': 'Quantity_Price_5',
  'groupe-expédition-vendeur': 'merchant_shipping_group',
  'Type de prix progressif': 'Progressive_Price_Type',
  'Limite inférieure progressive 1': 'lower_limit_progressive_1', // TODO not amazon name, change when got the English one
  'Prix progressif 1': 'price_progressive_1', // TODO not amazon name, change when got the English one
  'Limite inférieure progressive 2': 'lower_limit_progressive_2', // TODO not amazon name, change when got the English one
  'Prix progressif 2': 'price_progressive_2', // TODO not amazon name, change when got the English one
  'Limite inférieure progressive 3': 'lower_limit_progressive_3', // TODO not amazon name, change when got the English one
  'Prix progressif 3': 'price_progressive_3', // TODO not amazon name, change when got the English one
  'Quantité minimum de commande': 'minimum_order_quantity', // TODO not amazon name, change when got the English one
  'Vendre le stock restant': 'sell_the_rest', // TODO not amazon name, change when got the English one
  'type-paiement-exclus-optionnel': 'type_excluded_payment_optional', // TODO not amazon name, change when got the English one

  // Italian
  "Nome dell'articolo": 'item_name',
  "Descrizione dell'articolo": 'item_description',
  'Numero offerta': 'listing_id',
  'SKU venditore': 'seller_sku',
  Prezzo: 'price',
  Quantità: 'quantity',
  'Data di creazione': 'open_date',
  'Articolo per la vendita': 'item_is_marketplace',
  'Tipo di identificativo del prodotto': 'product_id_type',
  "Note sull'articolo": 'item_note',
  "Condizione dell'articolo": 'item_condition',
  'Spedizione internazionale': 'will_ship_internationally',
  'Spedizione Express': 'expedited_shipping',
  'Identificativo del prodotto': 'product_id',
  'Aggiungi o elimina': 'add_delete',
  'Quantità in sospeso': 'pending_quantity',
  'Canale di gestione': 'fulfillment_channel',
  'Prezzo commerciale': 'Business_Price',
  'Tipo sconto per quantità': 'Quantity_Price_Type',
  'Limite inferiore quantità 1': 'Quantity_Lower_Bound_1',
  'Prezzo per quantità 1': 'Quantity_Price_1',
  'Limite inferiore quantità 2': 'Quantity_Lower_Bound_2',
  'Prezzo per quantità 2': 'Quantity_Price_2',
  'Limite inferiore quantità 3': 'Quantity_Lower_Bound_3',
  'Prezzo per quantità 3': 'Quantity_Price_3',
  'Limite inferiore quantità 4': 'Quantity_Lower_Bound_4',
  'Prezzo per quantità 4': 'Quantity_Price_4',
  'Limite inferiore quantità 5': 'Quantity_Lower_Bound_5',
  'Prezzo per quantità 5': 'Quantity_Price_5',
  'gruppo-spedizione-venditore': 'merchant_shipping_group',
  'Tipo di prezzo con sconto': 'Progressive_Price_Type',
  'Limite inferiore con sconto 1': 'lower_limit_progressive_1', // TODO not amazon name, change when got the English one
  'Prezzo con sconto 1': 'price_progressive_1', // TODO not amazon name, change when got the English one
  'Limite inferiore con sconto 2': 'lower_limit_progressive_2', // TODO not amazon name, change when got the English one
  'Prezzo con sconto 2': 'price_progressive_2', // TODO not amazon name, change when got the English one
  'Limite inferiore con sconto 3': 'lower_limit_progressive_3', // TODO not amazon name, change when got the English one
  'Prezzo con sconto 3': 'price_progressive_3', // TODO not amazon name, change when got the English one
  'Quantità minima per ordine': 'minimum_order_quantity', // TODO not amazon name, change when got the English one
  'Vendi rimanenze': 'sell_the_rest', // TODO not amazon name, change when got the English one

  // Japanese
  商品名: 'item_name',
  コンディション説明: 'item_description',
  出品ID: 'listing_id',
  出品者SKU: 'seller_sku',
  価格: 'price',
  数量: 'quantity',
  出品日: 'open_date',
  // 'Artikel ist Marketplace-Angebot': 'item_is_marketplace',
  商品IDタイプ: 'product_id_type',
  // 'Anmerkung zum Artikel': 'item_note',
  コンディション: 'item_condition',
  国外へ配送可: 'will_ship_internationally',
  迅速な配送: 'expedited_shipping',
  商品ID: 'product_id',
  // 'hinzufgen-lschen': 'add_delete',
  在庫数: 'asin1',
  // 'Anzahl Bestellungen': 'pending_quantity',
  'フルフィルメント・チャンネル': 'fulfillment_channel',
  法人価格: 'Business_Price',
  数量割引のタイプ: 'Quantity_Price_Type',
  数量の下限1: 'Quantity_Lower_Bound_1',
  数量割引1: 'Quantity_Price_1',
  数量の下限2: 'Quantity_Lower_Bound_2',
  数量割引2: 'Quantity_Price_2',
  数量の下限3: 'Quantity_Lower_Bound_3',
  数量割引3: 'Quantity_Price_3',
  数量の下限4: 'Quantity_Lower_Bound_4',
  数量割引4: 'Quantity_Price_4',
  数量の下限5: 'Quantity_Lower_Bound_5',
  数量割引5: 'Quantity_Price_5',
  使用しない支払い方法: 'type_excluded_payment_optional', // TODO not amazon name, change when got the English one
  ポイント: 'point', // TODO not amazon name, change when got the English one
  累積購入割引価格タイプ: 'Discount_Price_Type', // TODO not amazon name, change when got the English one
  累積購入割引下限1: 'Discount_Lower_Bound_1', // TODO not amazon name, change when got the English one
  累積購入割引価格1: 'Discount_Price_1', // TODO not amazon name, change when got the English one'
  累積購入割引下限2: 'Discount_Lower_Bound_2', // TODO not amazon name, change when got the English one
  累積購入割引価格2: 'Discount_Price_2', // TODO not amazon name, change when got the English one'
  累積購入割引下限3: 'Discount_Lower_Bound_3', // TODO not amazon name, change when got the English one
  累積購入割引価格3: 'Discount_Price_3', // TODO not amazon name, change when got the English one
};

export const amazonMWSReturnsDictionary: Dictionary<string> = {
  'Item Name': 'Item name',
  'Order Amount': 'Order amount',
  'SafeT Action reason': 'SafeT action reason',
  'Refunded Amount': 'Refunded amount',
};

export const amazonMWSFeedbackDictionary: Dictionary<string> = {
  // Japanese
  日付: 'Date',
  評価レベル: 'Rating',
  コメント: 'Comments',
  出品者からの返信: 'Your Response',
  注文番号: 'Order ID',
  評価者のEメール: 'Rater Email',

  // German
  Datum: 'Date',
  Bewertung: 'Rating',
  Kommentar: 'Comments',
  'Ihre Antwort': 'Your Response',
  Transaktionsnummer: 'Order ID',
  'E-Mail des Bewertenden': 'Rater Email',

  // Spanish
  Fecha: 'Date',
  Rating: 'Rating',
  Comentarios: 'Comments',
  'Tu respuesta': 'Your Response',
  'Número de pedido': 'Order ID',
  'Correo electrónico del evaluador': 'Rater Email',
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
