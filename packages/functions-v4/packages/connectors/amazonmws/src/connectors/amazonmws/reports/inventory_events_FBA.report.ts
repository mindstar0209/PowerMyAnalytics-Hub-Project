import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type AmazonMwsInventoryEventsFBAReportConfig = ReportDataConfig;

export class AmazonMwsInventoryEventsFBAReport extends ConnectorReport<
  AmazonMwsAccount,
  AmazonMwsInventoryEventsFBAReportConfig
> {
  type = 'inventory_events_FBA';
  reportType = 'GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA';

  isBackfill = false;
  dataAvailabilityDescription = 'deprecated report';
  maxReportDays = 60; // no limit by amazon, just to prevent timeout...

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsInventoryEventsFBAReportConfig) {
    return new DataResponse([]); // TODO report is deprecated #3800
  }

  buildData(res: DataResponse) {
    const data: Dictionary<any> = {};

    res.forEach((event: any) => {
      const eventDate = event['snapshot-date'].substring(0, 10);
      if (!(event.sku in data)) {
        data[event.sku] = {};
      }
      if (!(eventDate in data[event.sku])) {
        data[event.sku][eventDate] = {date: eventDate, sku: event.sku, product_name: event['product-name']};
      }
      data[event.sku][eventDate][event.disposition] =
        (data[event.sku][eventDate][event.disposition] || 0) + Number(event.quantity);
    });

    return Object.values(data)
      .map(datum => Object.values(datum))
      .reduce((a: any[], b: any[]) => a.concat(b), []);
  }

  queries(account: AmazonMwsAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: AmazonMwsAccount) {
    return [{['account_id']: account.id}];
  }
}
