import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {EbayItemVariationsReportConfig} from './item_variations.report';
import {EbayAuth} from '../../../auth/ebay.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type EbayItemsAndVariationReportConfig = ReportDataConfig;

export class EbayItemsAndVariationReport extends LifetimeConnectorReport<
  EbayAccount,
  EbayItemsAndVariationReportConfig
> {
  type = 'items';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date';
  dateColumns = ['date'];
  groupKeys = ['ItemID'];

  async report(
    account: EbayAccount,
    dateRange: DateRange,
    config: EbayItemVariationsReportConfig
  ): Promise<DataResponse<{items_report: any; items_variation_report: any}>> {
    const client = EbayAuth.getClient(account);
    const req = await client.items(dateRange, config);

    const items: any[] = [];
    const itemsVariation: any[] = [];
    const today = toShortISO(new Date());

    const report = req.map((item: any) => {
      item.date = today;

      if (item.Variations) {
        item.isVariations = true; // flag for filtering in template
      }
      delete item.Variations;
      delete item.SellerProfiles;

      return item;
    });
    items.push(report);
    console.log('11111', items);

    const res = req.data
      .filter((item: any) => item.Variations)
      .map((item: any) => {
        let variations = item.Variations.Variation;
        variations = Array.isArray(variations) ? variations : [variations]; // if single variation

        return variations.map((variation: any) => {
          variation.date = today;
          variation.ItemID = item.ItemID;

          variation.QuantityAvailable = variation.Quantity - variation.SellingStatus.QuantitySold;

          variation.SellingStatus_CurrentPrice = variation.StartPrice;
          variation.variation =
            variation.VariationSpecifics.NameValueList.Name + ': ' + variation.VariationSpecifics.NameValueList.Value;
          delete variation.VariationSpecifics;
          delete variation.VariationTitle;

          return variation;
        });
      })
      .reduce((a: any[], b: any[]) => a.concat(b), []);
    itemsVariation.push(res);
    console.log('22222', res);

    return new DataResponse({
      items_report: items,
      items_variation_report: itemsVariation,
    });
  }

  reportQueries(account: EbayAccount): Dictionary[] {
    return [];
  }
}
