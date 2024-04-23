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
import {collectCustomProperties} from './utils';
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

    const dealOwners = account.dealOwners || {};
    const dealStages = account.dealStages || {};

    const customProperties = account.customproperties ? account.customproperties[this.type].map(p => p.name) : [];
    const properties = HubSpotDefaultProperties[this.type].concat(customProperties);

    // make 2 reports with different queries - for created and modified reports. if modified failed at list we got the created
    const req = await client.searchByType(this.type, config, dateRange, properties);

    if (Array.isArray(req.data)) {
      // case of split date range
      return req;
    }

    const customPropertiesSet = new Set(customProperties);

    const report = req.data.results.map((entity: any) => entity.properties);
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

      if (datum.hs_closed_amount) {
        // You should consider changing 'hubspot_deals - hs_closed_amount' to be a text field.
        // Parsing as a number does not retain its value - '68.800003051757813' is not equal to '68.80000305175781'
        datum.hs_closed_amount = Number(datum.hs_closed_amount);
      }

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
    return this.queries(account);
  }

  datesConfig() {
    return {
      type: 'SELECT_SINGLE',
      name: `date_${this.type}`,
      displayName: 'Deals dates based on',
      helpText: 'Deals dates based on',
      integrations: {ga: false},
      options: [
        {
          label: 'Create Date',
          value: 'createdate',
        },
        {
          label: 'Last Modified Date',
          value: 'hs_lastmodifieddate',
        },
        {
          label: 'Closed Date',
          value: 'closedate',
        },
      ],
      parameterControl: {allowOverride: true},
    } as ConfigItem;
  }
}
