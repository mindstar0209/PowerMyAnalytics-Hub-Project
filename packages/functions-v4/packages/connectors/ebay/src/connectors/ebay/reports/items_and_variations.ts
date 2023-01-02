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
  snapshotDateColumn = 'date';
  dateColumns = ['date'];
  groupKeys = ['ItemID'];
  dataAvailabilityDays = {start: 0, end: Infinity};

  async report(
    account: EbayAccount,
    dateRange: DateRange,
    config: EbayItemVariationsReportConfig
  ): Promise<DataResponse<{items: any; item_variations: any}>> {
    const client = EbayAuth.getClient(account);
    const req = await client.items(dateRange, config);

    const items: any[] = [];
    const itemsVariation: any[] = [];
    const today = toShortISO(new Date());

    for (const datum of req.data) {
      // build items variations
      if (datum.Variations) {
        let variations = datum['Variations'].Variation;
        variations = Array.isArray(variations) ? variations : [variations]; // if single variation
        for (const variation of variations) {
          variation.date = today;
          variation.ItemID = datum.ItemID;
          const variationQuantity = variation.Quantity ?? 0;
          variation.QuantityAvailable = variationQuantity - variation.SellingStatus.QuantitySold;
          variation.SellingStatus_CurrentPrice = variation.StartPrice;
          variation.variation =
            variation.VariationSpecifics.NameValueList.Name + ': ' + variation.VariationSpecifics.NameValueList.Value;

          delete variation.VariationSpecifics;
          delete variation.VariationTitle;

          itemsVariation.push(variation);
        }
      }

      // build item report
      datum.date = today;
      datum.isVariations = Boolean(datum.Variations); // flag for filtering in template

      delete datum.Variations;
      delete datum.SellerProfiles;

      items.push(datum);
    }
    return new DataResponse({
      items: items,
      item_variations: itemsVariation,
    });
  }

  queries(account: EbayAccount) {
    return [{ebayId: account.id}];
  }

  reportQueries(account: EbayAccount): Dictionary[] {
    return [];
  }
}
