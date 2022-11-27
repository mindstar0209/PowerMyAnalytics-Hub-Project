import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {filterGenerator, mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ShopifyBaseReport, ShopifyDeliveryMetricsReportConfig} from './_base.report';
import {ShopifyAccount} from '../../../shopify.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ShopifyAuth} from '../../../auth/shopify.auth';

export type ShopifyLineItemsReportConfig = ReportDataConfig;

export class ShopifyLineItemsReport extends ShopifyBaseReport {
  type = 'line_items';

  isOverrideDb = false;
  isDateRangeExclusive = true;
  maxReportDays = Infinity;

  joins = {
    orders_dimensions: {isUnique: true, keys: ['order_id']},
    inventory: {isUnique: true, keys: ['product_id']},
    inventory_variations: {isUnique: true, keys: ['product_id', 'sku']},
  };

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyDeliveryMetricsReportConfig) {
    const client = ShopifyAuth.getClient(account);

    return client.createLineItemsBulkOperation(dateRange);
  }

  private buildLineItem(datum: any) {
    if (datum.product) {
      datum.product.id = this.extractId(datum.product.id);
      if (datum.product.tags) {
        datum.product.tags = datum.product.tags.join(',');
      }
    } else {
      // fallback for deleted products - get only title and vendor #1426
      datum.product = {title: datum.title, vendor: datum.vendor};
    }
    delete datum.title;
    delete datum.vendor;

    datum.line_item_amount = Number(datum.originalUnitPriceSet?.shopMoney.amount);
    datum.line_item_gross_amount = Number(datum.originalTotalSet?.shopMoney.amount);
    delete datum.originalUnitPriceSet;
    delete datum.originalTotalSet;

    datum.line_item_net_amount = datum.line_item_gross_amount + datum.line_item_discount;
    datum.line_item_total_amount = datum.line_item_net_amount + datum.line_item_taxes;
  }

  private buildShippingItem(datum: any) {
    datum.line_item_shipping = Number(datum.originalPriceSet?.shopMoney.amount) + datum.line_item_discount;
    delete datum.originalPriceSet;

    datum.line_item_gross_amount = 0;
    datum.line_item_net_amount = 0;

    if (datum.line_item_shipping === 0) {
      // free shipping
      datum.line_item_total_amount = 0;
      datum.line_item_discount = 0;
    } else {
      datum.line_item_total_amount = datum.line_item_shipping + datum.line_item_taxes;
    }
  }

  private buildItemByType(type: 'shipping' | 'items', datum: any) {
    switch (type) {
      case 'shipping':
        this.buildShippingItem(datum);
        break;
      case 'items':
        this.buildLineItem(datum);
        break;
    }
  }

  buildData(res: Generator) {
    // JSONL contains lines of Orders and separate lines for the LineItems (line item contains __parentId)
    const orders: Dictionary = {}; // map of order and is processedAt date & isOrder flag
    const data = Array.from(res);

    data
      .filter((line: any) => !line.__parentId)
      .forEach((o: any) => {
        orders[this.extractId(o.id)] = {date: o.processedAt, isOrder: 1};
      });

    // filter only LineItems from JSONL
    return mapGenerator(
      filterGenerator(data, (line: any) => line.__parentId),
      (datum: any) => {
        datum.line_item_id = this.extractId(datum.id);
        delete datum.id;
        datum.order_id = this.extractId(datum.__parentId);
        delete datum.__parentId;
        datum.date = orders[datum.order_id].date;

        datum.orders = orders[datum.order_id].isOrder;
        delete orders[datum.order_id].isOrder; // for proper order counting, only one item from the order should be counted as one.

        datum.line_item_taxes = (datum.taxLines ?? [])
          .map((t: any) => Number(t.priceSet.shopMoney.amount))
          .reduce((a: number, b: number) => a + b, 0);
        delete datum.taxLines;

        const discounts = datum.totalDiscountSet ? Number(datum.totalDiscountSet?.shopMoney.amount) : 0;
        datum.line_item_discount = -discounts; // in the UI the discounts data displayed with a negative sign
        delete datum.totalDiscountSet;

        const lineType = 'deliveryCategory' in datum ? 'shipping' : 'items';
        delete datum.deliveryCategory;
        this.buildItemByType(lineType, datum);

        return datum;
      }
    );
  }
}
