import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotReportDataConfig} from '../hubspot.connector';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {HubSpotDefaultProperties} from '../constants';
import {createBody} from './utils';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class HubspotLineItemsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'line_items';
  dateColumns = ['createdate'];
  groupKeys = ['line_item_hs_object_id'];
  isDateRangeExclusive = true;

  joins = {deals: {isUnique: true, keys: ['deal_hs_object_id']}};

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    // TODO handling with line items custom properties
    const properties = HubSpotDefaultProperties[config.type];
    const body = createBody(config, dateRange, properties);
    const req = await client.getCustomObjects(config.type, config.type, body);

    if (Array.isArray(req.data)) {
      // case of split date range
      return req;
    }
    const res = req.data.results;
    const indexId = 'line_item_hs_object_id';
    const report = res.map((entity: any) => entity.properties);
    report.forEach((datum: any) => {
      datum[indexId] = datum.hs_object_id; // unique name for object id
      delete datum.hs_object_id;
      datum.date = datum.createdate;
      return datum;
    });
    if (report.length) {
      // figure out line item associated deal
      const associationsReq: DataResponse = await client.getAssociations({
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

  queries(account: HubspotAccount) {
    return [
      {account_id: account.id, filter: 'created', type: this.type},
      {account_id: account.id, filter: 'modified', type: this.type},
    ];
  }
}
