import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotDefaultProperties, HubSpotReportDataConfig} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class HubspotLineItemsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'line_items';
  dateColumns = ['createdate'];
  groupKeys = ['line_item_hs_object_id'];
  isDateRangeExclusive = true;
  isOverrideDb = false; // do not delete by date range, replace by key. for updated entities.

  joins = {deals: {isUnique: true, keys: ['deal_hs_object_id']}};

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    // #4385 https://legacydocs.hubspot.com/docs/methods/line-items/get-all-line-items
    if (account.scopes.includes('e-commerce') || account.scopes.includes('crm.objects.line_items.read')) {
      const client = HubSpotAuth.getClient(account);

      // TODO handling with line items custom properties
      const properties = HubSpotDefaultProperties[this.type];

      const req = await client.searchByType(this.type, config, dateRange, properties);

      if (Array.isArray(req.data)) {
        // case of split date range
        return req;
      }

      const indexId = 'line_item_hs_object_id';

      const report = req.data.results.map((entity: any) => entity.properties);
      report.forEach((datum: any) => {
        datum[indexId] = datum.hs_object_id; // unique name for object id
        delete datum.hs_object_id;
        datum.date = datum.createdate;

        return datum;
      });

      if (report.length) {
        // figure out line item associated deal
        const associationsReq = await client.associations({
          inputs: report.map((datum: any) => ({id: datum[indexId]})),
        });

        const associationsRes = associationsReq.data.results;

        const associations: Dictionary = {};
        associationsRes.forEach((datum: any) => {
          associations[datum.from.id] = datum.to[0].id;
        });

        report.forEach((datum: any) => {
          datum.deal_hs_object_id = associations[datum.line_item_hs_object_id];
        });
      }

      return new DataResponse(report, req.extras, account.timezone);
    }

    return new DataResponse([]);
  }

  queries(account: HubspotAccount) {
    return [
      {account_id: account.id, filter: 'created'},
      {account_id: account.id, filter: 'modified'},
    ];
  }

  reportQueries(account: HubspotAccount) {
    return this.queries(account);
  }
}
