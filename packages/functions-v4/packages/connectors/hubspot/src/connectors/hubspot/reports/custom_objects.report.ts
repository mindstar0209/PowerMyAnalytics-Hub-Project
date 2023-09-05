import {HubspotAccount} from '../../../hubspot.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../hubspot.connector';

export const HubspotPropertiesSearchLastModifiedDate: Dictionary<string> = {
  contacts: 'lastmodifieddate',
  companies: 'hs_lastmodifieddate',
  deals: 'hs_lastmodifieddate',
  tickets: 'hs_lastmodifieddate',
  line_items: 'hs_lastmodifieddate',
};

export async function customObjectsReport(
  account: HubspotAccount,
  dateRange: DateRange,
  config: HubSpotReportDataConfig
) {
  if (!account.customObjects) throw new Error('Custom objects required!');

  if (config.fields) {
    const client = HubspotAuth.getClient(account);

    // Custom objects should behave as dateRangeExclusive tables
    dateRange.exclusive = true;
    dateRange.end.setDate(dateRange.end.getDate() + 1);

    const properties: string[] = config.fields.map(f => f.slice(config.type.length + 1)).filter(Boolean);
    const body = createBody(config, dateRange, properties);

    // https://developers.hubspot.com/docs/api/crm/search
    const req = await client.getCustomObjects(account.customObjects[config.type].id, config.type, body);
    if (Array.isArray(req.data)) {
      // case of split date range
      return req;
    }
    const res = req.data.results;

    const dealOwners = account.dealOwners || {};

    const report = res
      .map((entity: any) => entity.properties)
      .map((datum: any) => {
        const date = datum.hs_createdate;

        // resolve ids
        if (datum.hubspot_owner_id) {
          datum.hubspot_owner = dealOwners[datum.hubspot_owner_id];
        }

        // add custom object table name as fields prefix
        datum = {[config.type]: datum};

        datum.date = date;

        return datum;
      });

    return new DataResponse(report, req.extras, account.timezone);
  }

  return new DataResponse([]);
}

function createBody(config: HubSpotReportDataConfig, dateRange: DateRange, properties: any) {
  let filter = {};
  switch (config.filter) {
    case 'created':
      const createdDate = config.type.startsWith('custom_obj_') ? 'hs_createdate' : 'createdate';

      filter = {
        filters: [
          {
            propertyName: createdDate,
            operator: 'GTE',
            value: dateRange.start.getTime(),
          },
          {
            propertyName: createdDate,
            operator: 'LT',
            value: dateRange.end.getTime(),
          },
        ],
      };
      break;
    case 'modified':
      filter = {
        filters: [
          {
            propertyName: HubspotPropertiesSearchLastModifiedDate[config.type],
            operator: 'GTE',
            value: dateRange.start.getTime(),
          },
          {
            propertyName: HubspotPropertiesSearchLastModifiedDate[config.type],
            operator: 'LT',
            value: dateRange.end.getTime(),
          },
          {
            propertyName: 'createdate',
            operator: 'LT',
            value: dateRange.start.getTime(),
          },
        ],
      };
      break;
  }
  return {
    filterGroups: [filter],
    properties: properties,
    limit: 100,
    after: config.page || 0,
  };
}
