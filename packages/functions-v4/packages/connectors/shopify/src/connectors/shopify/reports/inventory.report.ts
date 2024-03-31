import {ShopifyBaseReportConfig, ShopifyDateInvariantBaseReport} from './_base.report';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyAccount} from '../../../shopify.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {mapAsyncGenerator} from '@pma/shared/utils/generator/generator';

export class ShopifyInventoryReport extends ShopifyDateInvariantBaseReport {
  type = 'inventory';

  dataAvailabilityDescription = 'We only store the last known inventory value, without any historical changes';

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig) {
    const client = ShopifyAuth.getClient(account);

    return client.createInventoryBulkOperation();
  }

  buildData(res: AsyncGenerator) {
    const today = new Date();

    return mapAsyncGenerator(res, (datum: any) => {
      datum.date = today;
      datum.product_id = this.extractId(datum.id);
      delete datum.id;

      datum.product_tags = datum.tags.join(', ');

      return datum;
    });
  }
}
