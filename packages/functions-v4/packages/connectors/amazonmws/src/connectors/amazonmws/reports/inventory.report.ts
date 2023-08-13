import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsDateInvariantReportConfig, BaseDataInvariantReports} from './_baseDateInvariantReports';
import {amazonMWSMarketplaces} from '../constants';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import * as httpErrors from 'http-errors';
import {baseBuildData, fixDate} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

const amazonMWSInventoryDictionary: Dictionary<string> = {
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

export class AmazonMwsInventoryReport extends BaseDataInvariantReports {
  type = 'inventory';
  reportType = 'GET_MERCHANT_LISTINGS_DATA';

  maxReportDays = Infinity;
  isBackfill = false;
  joins = {estimated_fee: {keys: ['seller_sku', 'marketplace_id'], onlyLastRow: true}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsDateInvariantReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);

    const firstRow = res.at(0);
    const today = fixDate();

    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;
    // Translate columns names: Spanish | German | French | Italian
    if (firstRow['ASIN 1'] || !firstRow['price']) {
      res.map((datum: any) => {
        const translated: any = {};
        Object.keys(datum).forEach(key => {
          // eslint-disable-next-line no-control-regex
          // TODO check and update dictionary for other languages with non non ascii characters
          // const key_ = key.replace(/[^\x00-\x7F]/g, ''); // remove non ascii characters
          translated[amazonMWSInventoryDictionary[key] || key] = datum[key]; // translate key name if needed
        });

        // fix open_date
        if (translated.open_date && translated.open_date.includes('/')) {
          const date = translated.open_date.substring(0, 10).split('/');
          translated.open_date = amazonMWSMarketplaces[account.marketplace].format
            .replace('XX', date[2].substring(0, 2)) // split and take Year first 2 digits
            .replace('YY', date[2].substring(2, 4)) // ... last 2 digits
            .replace('MM', date[0])
            .replace('DD', date[1]);
        }
        return translated;
      });
    }

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);

      if (isNaN(fixed.quantity) || (fixed.pending_quantity && isNaN(fixed.pending_quantity))) {
        throw new httpErrors.BadRequest('quantity should be a number');
      }

      fixed.date = today;
      fixed.marketplace_name = marketplaceName;
      fixed.asin = fixed.asin1;
      fixed.inventory_quantity = Number(fixed.quantity);
      delete fixed.asin1;
      delete fixed.quantity;

      return fixed;
    });
  }

  reportQueries(account: AmazonMwsAccount) {
    const marketplaces = account.marketplaces || [];

    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
      return !s || !s.has(t);
    };

    return marketplaces
      .filter(m => isSupported(m, 'inventory'))
      .map(c => ({
        ['account_id']: account.id,
        marketplace_id: c,
      })); // single marketplace per request
  }
}
