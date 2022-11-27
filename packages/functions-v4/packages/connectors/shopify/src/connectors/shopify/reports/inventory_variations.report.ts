import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ShopifyDateInvariantBaseReport, ShopifyDeliveryMetricsReportConfig} from './_base.report';
import {filterGenerator, mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {ShopifyAccount} from '../../../shopify.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ShopifyAuth} from '../../../auth/shopify.auth';

export type ShopifyInventoryVariationsReportConfig = ReportDataConfig;

export class ShopifyInventoryVariationsReport extends ShopifyDateInvariantBaseReport {
  type = 'inventory_variations';

  dataAvailabilityDescription = 'We only store the last known inventory value, without any historical changes';
  dataAvailabilityDays = {start: 0, end: 0};

  joins = {inventory: {isUnique: true, keys: ['product_id']}};

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyDeliveryMetricsReportConfig) {
    const client = ShopifyAuth.getClient(account);

    return client.createInventoryVariationsBulkOperation();
  }

  buildData(res: Generator): Generator {
    const today = new Date();

    // filter only Variants from JSONL
    return mapGenerator(
      filterGenerator(res, (variant: any) => variant.__parentId),
      (datum: any) => {
        datum.date = today;
        datum.product_id = this.extractId(datum.__parentId);
        delete datum.__parentId;

        datum.variantTitle = datum.title;
        delete datum.title;

        return datum;
      }
    );
  }
}
