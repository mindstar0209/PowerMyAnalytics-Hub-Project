import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotReportDataConfig} from '../constants';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import * as httpErrors from 'http-errors';

export class HubspotCustomObjectsReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'custom_objects';
  isCache = false;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig): Promise<DataResponse> {
    if (this.type === config.type && config.fields) {
      const customObjects = new Set(config.fields.map(field => field.split('@')[0]));

      if (customObjects.size > 1) {
        throw new httpErrors.BadRequest(
          "Can't mix and match fields from different tables | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/error-can-t-mix-and-match-fields-from-different-tables-for-debugging-purposes-your-subscription-id-is#Cause"
        );
      }

      config.type = [...customObjects][0];
    }

    if (account.customObjects && config.type in account.customObjects && config.fields) {
      const client = HubSpotAuth.getClient(account);

      // Custom objects should behave as dateRangeExclusive tables
      dateRange.exclusive = true;
      dateRange.end.setDate(dateRange.end.getDate() + 1);
      const properties: string[] = config.fields.map(f => f.slice(config.type.length + 1)).filter(Boolean);
      config.filter = 'created';
      const req = await client.customObject(account.customObjects[config.type].id, config, dateRange, properties);

      const res = req.data;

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
}
