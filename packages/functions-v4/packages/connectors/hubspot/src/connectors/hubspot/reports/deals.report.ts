import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {
  HubSpotDefaultProperties,
  HubSpotForecastCategory,
  HubspotPropertiesIdPref,
  HubSpotReportDataConfig,
  HubspotRoundingFields,
} from '../constants';
import {collectCustomProperties, createBody} from './utils';
import {ConfigItem} from '@pma/shared/types/connector';

export class HubspotDealsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'deals';
  dateColumns = ['createdate', 'hs_lastmodifieddate', 'closedate'];
  groupKeys = ['deal_hs_object_id'];
  interpolate = false;
  isDateRangeExclusive = true;
  isOverrideDb = false; // do not delete by date range, replace by key. for updated entities.

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && this.type in account.customObjects)
      return await client.customObject(account, dateRange, config);

    const dealOwners = account.dealOwners || {};
    const dealStages = account.dealStages || {};

    const customProperties = account.customproperties ? account.customproperties[this.type].map(p => p.name) : [];
    const properties = HubSpotDefaultProperties[this.type].concat(customProperties);

    // make 2 reports with different queries - for created and modified reports. if modified failed at list we got the created
    const body = createBody(config, dateRange, properties);

    // https://developers.hubspot.com/docs/api/crm/search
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
      const pipelineId = datum.pipeline;
      if (pipelineId in dealStages) {
        datum.pipeline = dealStages[pipelineId] ? dealStages[pipelineId].label : pipelineId;
        datum.dealstage = dealStages[pipelineId] ? dealStages[pipelineId].stages[datum.dealstage] : datum.dealstage;
      }
      datum.hs_manual_forecast_category = datum.hs_manual_forecast_category
        ? HubSpotForecastCategory[datum.hs_manual_forecast_category]
        : null;
      datum.hs_is_closed = datum.hs_is_closed === 'true'; // make it boolean not string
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
    return [{account_id: account.id}];
  }

  datesConfig() {
    return {
      type: 'SELECT_MULTIPLE',
      name: `date_${this.type}`,
      displayName: `Deals dates based on`,
      helpText: `What date to go by when reporting ${this.title}`,
      integrations: {ga: false},
      options: this.dateColumns.map((field, i) => ({label: field, value: i == 0 ? '' : field})),
      parameterControl: {allowOverride: true},
    } as ConfigItem;
  }
}
