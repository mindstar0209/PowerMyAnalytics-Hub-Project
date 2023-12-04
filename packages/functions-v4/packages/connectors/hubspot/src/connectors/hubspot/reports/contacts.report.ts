import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotDefaultProperties, HubSpotReportDataConfig} from '../constants';
import {ConfigItem} from '@pma/shared/types/connector';

export class HubspotContactsReport extends LifetimeConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'contacts';
  dateColumns = [
    'createdate',
    'hs_lifecyclestage_lead_date',
    'hs_lifecyclestage_marketingqualifiedlead_date',
    'hs_lifecyclestage_opportunity_date',
    'hs_lifecyclestage_salesqualifiedlead_date',
    'hs_lifecyclestage_evangelist_date',
    'hs_lifecyclestage_customer_date',
    'hs_lifecyclestage_subscriber_date',
    'hs_lifecyclestage_other_date',
    'first_conversion_date',
    'recent_conversion_date',
  ];
  groupKeys = ['hs_object_id'];
  interpolate = false;

  joins = {companies: {isUnique: true, keys: ['company_hs_object_id']}};

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    if (account.customObjects && this.type in account.customObjects)
      return await client.customObjects(account, dateRange, config);

    const owners = account.dealOwners || {};
    const contactPersona = account.contactPersona || {};
    const customProperties: string[] = account.customproperties
      ? account.customproperties[this.type].map(p => p.name)
      : [];

    let properties = HubSpotDefaultProperties[this.type];

    // getting "Request-URI Too Large" error, do not ask for custom properties for accounts that have a lot of them #3727
    const propertiesLength = properties.join(',').length;
    const customPropertiesLength = customProperties.join(',').length;
    if (customPropertiesLength + propertiesLength <= 15012) {
      properties = HubSpotDefaultProperties[this.type].concat(customProperties);
    }

    const req = await client.contacts(properties.join(','), config.page);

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

  datesConfig() {
    return {
      type: 'SELECT_MULTIPLE',
      name: `date_${this.type}`,
      displayName: `Contacts dates based on`,
      helpText: `What date to go by when reporting ${this.title}`,
      integrations: {ga: false},
      options: this.dateColumns.map((field, i) => ({label: field, value: i == 0 ? '' : field})),
      parameterControl: {allowOverride: true},
    } as ConfigItem;
  }
}
