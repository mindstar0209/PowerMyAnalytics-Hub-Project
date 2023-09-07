import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../hubspot.connector';
import {HubSpotDefaultProperties} from '../constants';

export class HubspotContactsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'contacts';
  dateColumns = ['createdate'];
  groupKeys = ['hs_object_id'];

  joins = {companies: {isUnique: true, keys: ['company_hs_object_id']}};

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    const owners = account.dealOwners || {};
    const contactPersona = account.contactPersona || {};
    const customProperties: string[] = account.customproperties
      ? account.customproperties[config.type].map(p => p.name)
      : [];

    let properties = HubSpotDefaultProperties[config.type];

    // getting "Request-URI Too Large" error, do not ask for custom properties for accounts that have a lot of them #3727
    const propertiesLength = properties.join(',').length;
    const customPropertiesLength = customProperties.join(',').length;
    if (customPropertiesLength + propertiesLength <= 15012) {
      properties = HubSpotDefaultProperties[config.type].concat(customProperties);
    }

    const req = await client.getContacts(properties.join(','), config.page);

    const contacts = req.data.results;
    const customPropertiesSet = new Set(customProperties);
    const report = contacts
      .map((c: any) => c.properties)
      .map((datum: any, index: number) => {
        const fixed: any = {};
        const custom: any = {};
        Object.keys(datum).forEach(key => {
          fixed[key] = datum[key];
          if (customPropertiesSet.has(key)) {
            // collect custom properties
            if (fixed[key]) {
              custom[key] = fixed[key];
            }
            delete fixed[key];
          }
        });
        fixed.date = fixed.createdate;
        fixed.custom = JSON.stringify(custom);
        fixed.company_hs_object_id = fixed.associatedcompanyid; // for join
        if (fixed.total_revenue) {
          fixed.total_revenue = Number(fixed.total_revenue);
        }
        // resolve ids
        fixed.hubspot_owner = owners[fixed.hubspot_owner_id];
        fixed.hs_persona = contactPersona[fixed.hs_persona];
        delete contacts[index]; // clean memory
        return fixed;
      });
    return new DataResponse(report, req.extras, account.timezone);
  }

  queries(account: HubspotAccount) {
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return [{account_id: account.id}];
  }
}
