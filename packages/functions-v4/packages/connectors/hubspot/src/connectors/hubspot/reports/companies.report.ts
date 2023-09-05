import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {customObjectsReport} from './custom_objects.report';
import {HubSpotReportDataConfig} from '../hubspot.connector';
import {HubSpotDefaultProperties} from '../constants';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {collectCustomProperties} from './utils';

export class HubspotCompaniesReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'companies';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['createdate']; // TODO remove if default
  groupKeys = ['company_hs_object_id'];

  maxReportDays = Infinity;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    if (account.customObjects && config.type in account.customObjects)
      return await customObjectsReport(account, dateRange, config);

    const client = HubspotAuth.getClient(account);

    const customProperties: string[] = account.customproperties
      ? account.customproperties[config.type].map(p => p.name)
      : [];

    const properties: string[] = HubSpotDefaultProperties[config.type].concat(customProperties);

    const req = await client.getCompaines(properties, config.page);

    const companies = req.data.results;
    const customPropertiesSet: Set<string> = new Set(customProperties);
    const report = companies
      .map((c: any) => c.properties)
      .map((datum: any) => {
        datum.date = datum.createdate;
        datum.company_hs_object_id = datum.hs_object_id; // for join
        datum.company_name = datum.name;
        delete datum.hs_object_id;
        delete datum.name;
        datum.custom = collectCustomProperties(datum, customPropertiesSet);
        return datum;
      });
    return new DataResponse(report, req.extras, account.timezone);
  }

  queries(account: HubspotAccount) {
    // TODO
    /*
                                        const tasks = super.queries(account);
                                    ['deals', 'tickets', 'line_items'].forEach(type => {
                                        tasks[type] = [
                                            { [this.mainKey]: account.id, filter: 'created' },
                                            { [this.mainKey]: account.id, filter: 'modified' },
                                        ];
                                    });
                                    return tasks;
                                */
    return [];
  }
}
