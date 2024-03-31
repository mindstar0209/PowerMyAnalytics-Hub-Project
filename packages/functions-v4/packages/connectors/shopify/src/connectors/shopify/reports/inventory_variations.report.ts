import {ShopifyBaseReportConfig, ShopifyDateInvariantBaseReport} from './_base.report';
import {ShopifyAccount} from '../../../shopify.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {filterAsyncGenerator, mapAsyncGenerator} from '@pma/shared/utils/generator/generator';

export class ShopifyInventoryVariationsReport extends ShopifyDateInvariantBaseReport {
  type = 'inventory_variations';

  dataAvailabilityDescription = 'We only store the last known inventory value, without any historical changes';

  joins = {inventory: {isUnique: true, keys: ['product_id']}};

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig) {
    const client = ShopifyAuth.getClient(account);

    return client.createInventoryVariationsBulkOperation();
  }

  buildData(res: AsyncGenerator) {
    const today = new Date();
    let productId: any;
    let sku: any;
    let variantTitle: string;

    // filter only Variants from JSONL
    return mapAsyncGenerator(
      filterAsyncGenerator(res, (variant: any) => variant.__parentId),
      (datum: any) => {
        if ('sku' in datum) {
          datum.date = today;
          datum.product_id = this.extractId(datum.__parentId);
          delete datum.__parentId;
          delete datum.id;

          datum.variantTitle = datum.title;
          variantTitle = datum.title;
          delete datum.title;

          productId = datum.product_id;
          sku = datum.sku;

          return datum;
        } else if ('location' in datum) {
          datum.date = today;
          datum.committed = datum.quantities[0]?.quantity;
          datum.on_hand = datum.available + datum.committed;
          datum.product_id = productId;
          datum.sku = sku;
          datum.variantTitle = variantTitle;
          delete datum.quantities;
          delete datum.location.id;
          delete datum.__parentId;

          return datum;
        }
      }
    );
  }
}
