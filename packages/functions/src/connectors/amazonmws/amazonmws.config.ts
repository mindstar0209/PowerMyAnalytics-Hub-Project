import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface AmazonMWSAuthenticationConfig extends GrantAuthenticationConfig {
  application_id: string;
  aws_access_key_id: string;
  aws_secret_access_key: string;
  aws_selling_partner_role: string;
  pmaKeys: Dictionary<{ id: string, secret: string }>;
}

export const amazonmwsAuthenticationConfig: AmazonMWSAuthenticationConfig = {
  clientId: 'amzn1.application-oa2-client.6ab03c81472c47f691f0f56b3eeb032e',
  clientSecret: 'b67335a2eb6f74887ade99fb04bfbeada341df260010e143bcb8c2a932fd37d8',
  tokenHost: 'https://api.amazon.com',
  tokenPath: '/auth/o2/token',
  authorizationHost: 'https://sellercentral.amazon.com',
  authorizationPath: '/apps/authorize/consent',
  application_id: 'amzn1.sp.solution.02320ae3-67cb-455b-ac17-7015e9c88e01',
  aws_access_key_id:'AKIAQMI26I5PM3AOTZOK',
  aws_secret_access_key:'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',
  aws_selling_partner_role:'arn:aws:iam::026363184990:role/SellingPartnerAPIRole',
  pmaKeys: { // region to PMA access key and secret
    'na': {
      id: 'AKIAJN5QEWFQKMCFSS6A',
      secret: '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'
    },
    'eu': {
      id: 'AKIAIP5EJMXICKTTPGFA',
      secret: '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'
    },
    'fe': {
      id: 'AKIAJ4RV6PKEAZJAXMCQ',
      secret: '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'
    }
  }
};

export interface AmazonMWSMarketplace {
  id: string;
  name: string;
  region: string;
  format: string;
  apiUrl: string;
  sales_channel?: string;
  unSupportedReports?: Set<string>;
}

// async reports section
export const  amazonMWSReportTypeName: Dictionary<string> = {
  orders: '_GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_',
  inventory: '_GET_MERCHANT_LISTINGS_DATA_',
  estimated_fee: '_GET_REFERRAL_FEE_PREVIEW_REPORT_',
  inventory_FBA: '_GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA_',
  estimated_fee_FBA: '_GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA_',
  age_FBA: '_GET_FBA_INVENTORY_AGED_DATA_', // retrieve the newest snapshot date
  returns: '_GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE_',
  reimb: '_GET_FBA_REIMBURSEMENTS_DATA_',
  returns_FBA: '_GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA_',
  feedback: '_GET_SELLER_FEEDBACK_DATA_',
  inventory_events_FBA: '_GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA_',
  excess_inventory_FBA: '_GET_EXCESS_INVENTORY_DATA_',
};

// marketplace to region and apiURL
export const amazonMWSMarketplaces: Dictionary<AmazonMWSMarketplace> = {
  'ATVPDKIKX0DER': {
    id: 'ATVPDKIKX0DER',
    name: 'United States',
    region: 'na',
    format: 'XXYY-MM-DD',
    sales_channel: 'Amazon.com',
    apiUrl: 'mws.amazonservices.com'
  },
  'A1F83G8C2ARO7P': {
    id: 'A1F83G8C2ARO7P',
    name: 'United Kingdom',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.co.uk',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A1PA6795UKMFR9': {
    id: 'A1PA6795UKMFR9',
    name: 'Germany',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.de',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A13V1IB3VIYZZH': {
    id: 'A13V1IB3VIYZZH',
    name: 'France',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.fr',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A1RKKUPIHCS9HS': {
    id: 'A1RKKUPIHCS9HS',
    name: 'Spain',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.es',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'APJ6JRA9NG5V4': {
    id: 'APJ6JRA9NG5V4',
    name: 'Italy',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.it',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  // 'AAHKV2X7AFYLW': { // China - no pma developers id -> no support
  // name: 'China',
  //   region: '???',
  //   apiUrl: 'mws.amazonservices.com.cn',
  //   unSupportedReports: new Set(['excess_inventory_FBA', 'estimated_fee_FBA', 'age_FBA'])
  // },
  'A2EUQ1WTGCTBG2': {
    id: 'A2EUQ1WTGCTBG2',
    name: 'Canada',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.ca',
    sales_channel: 'Amazon.ca',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A21TJRUUN4KGV': {
    id: 'A21TJRUUN4KGV',
    name: 'India',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws.amazonservices.in',
    sales_channel: 'Amazon.in',
  },
  'A33AVAJ2PDY3EV': {
    id: 'A33AVAJ2PDY3EV',
    name: 'Turkey',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A39IBJ37TRP1C6': {
    id: 'A39IBJ37TRP1C6',
    name: 'Australia',
    region: 'fe',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.au',
    sales_channel: 'Amazon.com.au',
    unSupportedReports: new Set(['excess_inventory_FBA', 'estimated_fee_FBA', 'age_FBA'])
  },
  'A1VC38T7YXB528': {
    id: 'A1VC38T7YXB528',
    name: 'Japan',
    region: 'fe',
    format: 'XXMM-DD-YY', // for example, 20/06/19 as 2020-06-19
    apiUrl: 'mws.amazonservices.jp',
    unSupportedReports: new Set(['estimated_fee_FBA'])
  },
  'A2Q3Y263D00KWC': {
    id: 'A2Q3Y263D00KWC',
    name: 'Brazil',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A1AM78C64UM0Y8': {
    id: 'A1AM78C64UM0Y8',
    name: 'Mexico',
    region: 'na',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.mx',
    sales_channel: 'Amazon.com.mx',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A2VIGQ35RCS4UG': {
    id: 'A2VIGQ35RCS4UG',
    name: 'United Arab Emirates',
    region: 'eu',
    format: 'XXYY-DD-MM',
    apiUrl: 'mws.amazonservices.ae',
    sales_channel: 'Amazon.ae',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A19VAU5U5O7RUS': {
    id: 'A19VAU5U5O7RUS',
    name: 'Singapore',
    region: 'fe',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-fe.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA', 'estimated_fee_FBA', 'age_FBA'])
  },
  'ARBP9OOSHTCHU': {
    id: 'ARBP9OOSHTCHU',
    name: 'Egypt',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  },
  'A1805IZSGTT6HS': {
    id: 'A1805IZSGTT6HS',
    name: 'Netherlands',
    region: 'eu',
    format: 'XXYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com',
    sales_channel: 'Amazon.nl',
    unSupportedReports: new Set(['excess_inventory_FBA', 'age_FBA'])
  }
};

export const amazonMWSOrderStatuses = ['Complete','Pending','Pending - Waiting for Pick Up','On Trial','Cancelled','Shipping','Shipped', 'Shipped - Delivered to Buyer', 'Shipped - Returning to Seller', 'Shipped - Picked Up', 'Shipped - Returned to Seller', 'Shipped - Rejected by Buyer', 'Shipped - Waiting for Pick Up', 'Shipped - Out for Delivery', 'Shipped - Undeliverable', 'Shipped - Damaged', 'Shipped - Label Cancelled', 'Shipped - Lost in Transit'];

export const amazonMWSInventoryDictionary: Dictionary<string> = {
  'ASIN 1': 'asin1',
  'ASIN1': 'asin1',

  // Spanish
  'Ttulo del producto': 'item_name', // Título del producto
  'Descripcin del producto': 'item_description', // Descripción del producto
  'Identificador del listing': 'listing_id',
  'SKU del vendedor': 'seller_sku',
  'Precio': 'price',
  'Cantidad': 'quantity',
  'Fecha de creacin': 'open_date', // Fecha de creación
  'Columna en desuso': 'column_in_use', // not in regular report
  'Producto para vender': 'item_is_marketplace',
  'Tipo de identificador de producto': 'product_id_type',
  'Nota sobre el producto': 'item_note',
  'Estado del producto': 'item_condition',
  'Envo internacional': 'will_ship_internationally', // Envío internacional
  'Envo urgente': 'expedited_shipping', // Envío urgente
  'Identificador del producto': 'product_id',
  'Aadir o eliminar': 'add_delete', // Añadir o eliminar
  'Cantidad pendiente': 'pending_quantity',
  'Canal de gestin logstica': 'fulfillment_channel', // Canal de gestión logística
  'Precio de negocio': 'Business_Price',
  'Tipo de precio por cantidad': 'Quantity_Price_Type',
  'Lmite inferior 1 por cantidad': 'Quantity_Lower_Bound_1', // Límite inferior 1 por cantidad
  'Precio 1 por cantidad': 'Quantity_Price_1',
  'Lmite inferior 2 por cantidad': 'Quantity_Lower_Bound_2', // Límite inferior 2 por cantidad
  'Precio 2 por cantidad': 'Quantity_Price_2',
  'Lmite inferior 3 por cantidad': 'Quantity_Lower_Bound_3', // Límite inferior 3 por cantidad
  'Precio 3 por cantidad': 'Quantity_Price_3',
  'Lmite inferior 4 por cantidad': 'Quantity_Lower_Bound_4', // Límite inferior 4 por cantidad
  'Precio 4 por cantidad': 'Quantity_Price_4',
  'Lmite inferior 5 por cantidad': 'Quantity_Lower_Bound_5', // Límite inferior 5 por cantidad
  'Precio 5 por cantidad': 'Quantity_Price_5',
  'merchant-shipping-group': 'merchant_shipping_group',
  'Tipo de precio progresivo': 'type_price_progressive', // TODO not amazon name, change when got the English one
  'Cantidad de pedido mnima': 'minimum_order_quantity', // Cantidad de pedido mínima TODO not amazon name, change when got the English one
  'Vender el resto': 'sell_the_rest', // TODO not amazon name, change when got the English one

  // German
  'Artikelbezeichnung': 'item_name',
  'Artikelbeschreibung': 'item_description',
  'Angebotsnummer': 'listing_id',
  'Hndler-SKU': 'seller_sku', // Händler SKU
  'Preis': 'price',
  'Menge': 'quantity',
  'Erstellungsdatum': 'open_date',
  'Artikel ist Marketplace-Angebot': 'item_is_marketplace',
  'Produkt-ID-Typ': 'product_id_type',
  'Anmerkung zum Artikel': 'item_note',
  'Artikelzustand': 'item_condition',
  'Internationaler Versand': 'will_ship_internationally',
  'Expressversand': 'expedited_shipping',
  'Produkt-ID': 'product_id',
  'hinzufgen-lschen': 'add_delete', // hinzufügen-löschen
  'Anzahl Bestellungen': 'pending_quantity',
  'Versender': 'fulfillment_channel',
  'Geschftspreis': 'Business_Price', // Geschäftspreis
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
  'Hndlerversandgruppe': 'merchant_shipping_group', // Händlerversandgruppe

  // French
  'nom-produit': 'item_name',
  'description-article': 'item_description',
  'id-offre': 'listing_id',
  'sku-vendeur': 'seller_sku',
  'prix': 'price',
  'quantit': 'quantity', // quantité
  'date-ouverture': 'open_date',
  'article-est-marketplace': 'item_is_marketplace',
  'type-id-produit': 'product_id_type',
  'note-tat-article': 'item_note', // note état article
  'tat-produit': 'item_condition', // état-produit
  'expdition-international': 'will_ship_internationally', // expédition-international
  'livraison-express': 'expedited_shipping',
  'id-produit': 'product_id',
  'quantit-attente': 'pending_quantity',
  'canal-traitement': 'fulfillment_channel',
  'Prix professionnel': 'Business_Price',
  'Type de prix selon la quantit': 'Quantity_Price_Type', // Type de prix selon la quantité
  'Li  la quantit basse 1': 'Quantity_Lower_Bound_1', // Lié la quantité basse 1
  'Prix selon la quantit 1': 'Quantity_Price_1', // Prix selon la quantité 1
  'Li  la quantit basse 2': 'Quantity_Lower_Bound_2', // Lié la quantité basse 2
  'Prix selon la quantit 2': 'Quantity_Price_2', // Prix selon la quantité 2
  'Li  la quantit basse 3': 'Quantity_Lower_Bound_3', // Lié la quantité basse 3
  'Prix selon la quantit 3': 'Quantity_Price_3', // Prix selon la quantité 3
  'Li  la quantit basse 4': 'Quantity_Lower_Bound_4', // Lié la quantité basse 4
  'Prix selon la quantit 4': 'Quantity_Price_4', // Prix selon la quantité 4
  'Li  la quantit basse 5': 'Quantity_Lower_Bound_5', // Lié la quantité basse 5
  'Prix selon la quantit 5': 'Quantity_Price_5', // Prix selon la quantité 5
  'groupe-expdition-vendeur': 'merchant_shipping_group', // groupe-expédition-vendeur
  'type-paiement-exclus-optionnel': 'type_excluded_payment_optional', // TODO not amazon name, change when got the English one

  // Italian
  'Nome dell\'articolo': 'item_name',
  'Descrizione dell\'articolo': 'item_description',
  'Numero offerta': 'listing_id',
  'SKU venditore': 'seller_sku',
  'Prezzo': 'price',
  'Quantit': 'quantity', // quantità
  'Data di creazione': 'open_date',
  'Articolo per la vendita': 'item_is_marketplace',
  'Tipo di identificativo del prodotto': 'product_id_type',
  'Note sull\'articolo': 'item_note',
  'Condizione dell\'articolo': 'item_condition',
  'Spedizione internazionale': 'will_ship_internationally',
  'Spedizione Express': 'expedited_shipping',
  'Identificativo del prodotto': 'product_id',
  'Aggiungi o elimina': 'add_delete',
  'Quantit in sospeso': 'pending_quantity', // Quantità in sospeso
  'Canale di gestione': 'fulfillment_channel',
  'Prezzo commerciale': 'Business_Price',
  'Tipo sconto per quantit': 'Quantity_Price_Type', // Tipo sconto per quantità
  'Limite inferiore quantit 1': 'Quantity_Lower_Bound_1', // Limite inferiore quantità 1
  'Prezzo per quantit 1': 'Quantity_Price_1', // Prezzo per quantità 1
  'Limite inferiore quantit 2': 'Quantity_Lower_Bound_2', // Limite inferiore quantità 2
  'Prezzo per quantit 2': 'Quantity_Price_2', // Prezzo per quantità 2
  'Limite inferiore quantit 3': 'Quantity_Lower_Bound_3', // Limite inferiore quantità 3
  'Prezzo per quantit 3': 'Quantity_Price_3', // Prezzo per quantità 3
  'Limite inferiore quantit 4': 'Quantity_Lower_Bound_4', // Limite inferiore quantità 4
  'Prezzo per quantit 4': 'Quantity_Price_4', // Prezzo per quantità 4
  'Limite inferiore quantit 5': 'Quantity_Lower_Bound_5', // Limite inferiore quantità 5
  'Prezzo per quantit 5': 'Quantity_Price_5', // Prezzo per quantità 5
  'gruppo-spedizione-venditore': 'merchant_shipping_group',

  // Japanese
  '商品名': 'item_name',
  'コンディション説明': 'item_description',
  '出品ID': 'listing_id',
  '出品者SKU': 'seller_sku', // Händler SKU
  '価格': 'price',
  '数量': 'quantity',
  '出品日': 'open_date',
  // 'Artikel ist Marketplace-Angebot': 'item_is_marketplace',
  '商品IDタイプ': 'product_id_type',
  // 'Anmerkung zum Artikel': 'item_note',
  'コンディション': 'item_condition',
  '国外へ配送可': 'will_ship_internationally',
  '迅速な配送': 'expedited_shipping',
  '商品ID': 'product_id',
  // 'hinzufgen-lschen': 'add_delete',
  '在庫数': 'asin1',
  // 'Anzahl Bestellungen': 'pending_quantity',
  'フルフィルメント・チャンネル': 'fulfillment_channel',
  '法人価格': 'Business_Price',
  '数量割引のタイプ': 'Quantity_Price_Type',
  '数量の下限1': 'Quantity_Lower_Bound_1',
  '数量割引1': 'Quantity_Price_1',
  '数量の下限2': 'Quantity_Lower_Bound_2',
  '数量割引2': 'Quantity_Price_2',
  '数量の下限3': 'Quantity_Lower_Bound_3',
  '数量割引3': 'Quantity_Price_3',
  '数量の下限4': 'Quantity_Lower_Bound_4',
  '数量割引4': 'Quantity_Price_4',
  '数量の下限5': 'Quantity_Lower_Bound_5',
  '数量割引5': 'Quantity_Price_5',
  '使用しない支払い方法': 'type_excluded_payment_optional', // TODO not amazon name, change when got the English one
  'ポイント': 'point', // TODO not amazon name, change when got the English one
  '累積購入割引価格タイプ': 'Discount_Price_Type', // TODO not amazon name, change when got the English one
  '累積購入割引下限1': 'Discount_Lower_Bound_1', // TODO not amazon name, change when got the English one
  '累積購入割引価格1': 'Discount_Price_1', // TODO not amazon name, change when got the English one'
  '累積購入割引下限2': 'Discount_Lower_Bound_2', // TODO not amazon name, change when got the English one
  '累積購入割引価格2': 'Discount_Price_2', // TODO not amazon name, change when got the English one'
  '累積購入割引下限3': 'Discount_Lower_Bound_3', // TODO not amazon name, change when got the English one
  '累積購入割引価格3': 'Discount_Price_3', // TODO not amazon name, change when got the English one
};

export const amazonMWSReturnsDictionary: Dictionary<string> = {
  'Item Name': 'Item name',
  'Order Amount': 'Order amount',
  'SafeT Action reason': 'SafeT action reason',
  'Refunded Amount': 'Refunded amount',
};

export const amazonMWSFeedbackDictionary: Dictionary<string> = {
  // Japanese
  '日付': 'Date',
  '評価レベル': 'Rating',
  'コメント': 'Comments',
  '出品者からの返信': 'Your Response',
  '注文番号': 'Order ID',
  '評価者のEメール': 'Rater Email',

  // German
  'Datum': 'Date',
  'Bewertung': 'Rating',
  'Kommentar': 'Comments',
  'Ihre Antwort': 'Your Response',
  'Transaktionsnummer': 'Order ID',
  'E-Mail des Bewertenden': 'Rater Email',

  // Spanish
  'Fecha': 'Date',
  'Rating': 'Rating',
  'Comentarios': 'Comments',
  'Tu respuesta': 'Your Response',
  'Número de pedido': 'Order ID',
  'Correo electrónico del evaluador': 'Rater Email',
};
