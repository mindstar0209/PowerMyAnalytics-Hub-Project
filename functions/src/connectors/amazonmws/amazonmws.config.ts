import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface AmazonMWSAuthenticationConfig extends CredentialsAuthenticationConfig {
  pmaKeys: Dictionary<{ id: string, secret: string }>;
}

export const amazonmwsAuthenticationConfig: AmazonMWSAuthenticationConfig = {
  tokenHost: 'https://host',
  tokenPath: '-',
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

// marketplace to region and apiURL
export const amazonMWSMarketplaces: Dictionary<{ name: string, region: string, format: string, apiUrl: string }> = {
  'ATVPDKIKX0DER': {
    name: 'United States',
    region: 'na',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws.amazonservices.com'
  },
  'A1F83G8C2ARO7P': {
    name: 'United Kingdom',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com'
  },
  'A1PA6795UKMFR9': {
    name: 'Germany',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com'
  },
  'A13V1IB3VIYZZH': {
    name: 'France',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com'
  },
  'A1RKKUPIHCS9HS': {
    name: 'Spain',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com'
  },
  'APJ6JRA9NG5V4': {
    name: 'Italy',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com'
  },
  // 'AAHKV2X7AFYLW': { // China - no pma developers id -> no support
  // name: 'China',
  //   region: '???',
  //   apiUrl: 'mws.amazonservices.com.cn'
  // },
  'A2EUQ1WTGCTBG2': {
    name: 'Canada',
    region: 'na',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws.amazonservices.ca'
  },
  'A21TJRUUN4KGV': {
    name: 'India',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws.amazonservices.in'
  },
  'A33AVAJ2PDY3EV': {
    name: 'Turkey',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws-eu.amazonservices.com'
  },
  'A39IBJ37TRP1C6': {
    name: 'Australia',
    region: 'fe',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.au'
  },
  'A1VC38T7YXB528': {
    name: 'Japan',
    region: 'fe',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws.amazonservices.jp'
  },
  'A2Q3Y263D00KWC': {
    name: 'Brazil',
    region: 'na',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws.amazonservices.com'
  },
  'A1AM78C64UM0Y8': {
    name: 'Mexico',
    region: 'na',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws.amazonservices.com.mx'
  },
  'A2VIGQ35RCS4UG': {
    name: 'United Arab Emirates',
    region: 'eu',
    format: 'YYYY-DD-MM',
    apiUrl: 'mws.amazonservices.ae'
  },
  'A19VAU5U5O7RUS': {
    name: 'Singapore',
    region: 'fe',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws-fe.amazonservices.com'
  },
  'ARBP9OOSHTCHU': {
    name: 'Egypt',
    region: 'eu',
    format: 'YYYY-MM-DD',
    apiUrl: 'mws-eu.amazonservices.com'
  }
};

export const amazonMWSinventoryDictionary: Dictionary<string> = {
  'ASIN 1': 'asin1',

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
  'groupe-expdition-vendeur': 'merchant_shipping_group', // groupe-expédition-vendeur
};
