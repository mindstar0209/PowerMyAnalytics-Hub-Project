import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {
  HubSpotDefaultProperties,
  HubspotPropertiesIdPref,
  HubSpotReportDataConfig,
  HubspotRoundingFields,
} from '../constants';
import {collectCustomProperties, createBody} from './utils';

export class HubspotTicketsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'tickets';
  dateColumns = ['createdate'];
  groupKeys = ['ticket_hs_object_id'];
  interpolate = false;
  isDateRangeExclusive = true;
  isOverrideDb = false; // do not delete by date range, replace by key. for updated entities.

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && this.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    if (!account.scopes.includes('tickets')) {
      // new optional_scope 16/08/2020
      return new DataResponse([]);
    }

    const dealOwners = account.dealOwners || {};
    const ticketStages = account.ticketStages || {};
    const customProperties = account.customproperties ? account.customproperties[this.type].map(p => p.name) : [];
    const properties = HubSpotDefaultProperties[this.type].concat(customProperties);
    // make 2 reports with different queries - for created and modified reports. if modified failed at list we got the created
    const body = createBody(config, dateRange, properties);

    const req = await client.customObjectById(this.type, body);

    if (Array.isArray(req.data)) {
      // case of split date range
      return req;
    }
    const res = req.data.results;
    const customPropertiesSet = new Set(customProperties);
    const report = res.map((entity: any) => entity.properties);

    report.forEach((datum: any) => {
      // fallback for createdate (hs_createdate is hubspot api-hidden field)
      if (datum.createdate === '') {
        datum.createdate = datum.hs_createdate;
      }

      delete datum.hs_createdate;

      datum.date = datum.createdate;
      datum[`${HubspotPropertiesIdPref[this.type]}hs_object_id`] = datum.hs_object_id; // unique name for object id

      for (const field of HubspotRoundingFields) {
        if (datum[field]) {
          // Convert these fields to numbers
          datum[field] = Number(datum.amount_in_home_currency);
        }
      }
      // resolve ids
      datum.hubspot_owner = dealOwners[datum.hubspot_owner_id];
      const pipelineId = datum.hs_pipeline;
      if (pipelineId in ticketStages) {
        datum.hs_pipeline = ticketStages[pipelineId].label;
        datum.hs_pipeline_stage = ticketStages[pipelineId].stages[datum.hs_pipeline_stage];
      }

      delete datum.hs_object_id;

      datum.custom = collectCustomProperties(datum, customPropertiesSet);

      return datum;
    });

    return new DataResponse(report, req.extras, account.timezone);
  }

  queries(account: HubspotAccount) {
    return [
      {account_id: account.id, filter: 'created'},
      {account_id: account.id, filter: 'modified'},
    ];
  }

  reportQueries(account: HubspotAccount) {
    return [
      {account_id: account.id, filter: 'created'},
      {account_id: account.id, filter: 'modified'},
    ];
  }
}
