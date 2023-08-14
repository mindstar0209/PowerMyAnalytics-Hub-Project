import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {HubspotAccount} from '../../../hubspot.account';

export class HubspotConnectorConfig extends ConnectorConfig {
  async config(account: HubspotAccount) {
    // TODO: Add config
    const contactPersona = await this.contactPersona(account.token);
    const dealOwners = await this.dealOwners(account.token);
    const dealStages = await this.pipelineStages(account.token, 'deals');
    const ticketStages = await this.pipelineStages(account.token, 'tickets');
    // retrieve "contact", "companies", "deal", "ticket" custom properties
    const customproperties = {};
    await Promise.all(
      Object.entries(hubspot_config_1.HubspotPropertiesTypes).map(async ([type, version]) => {
        const properties = await this.properties(account.token, type, version);
        customproperties[type] = properties.custom.map(p => ({
          name: p.name,
          label: p.label,
          description: p.description,
          type: p.type,
        }));
      })
    );
    const customObjects = await this.customObjects(account);
    await services_1.accountsService.update(this.provider.id(account), {
      contactPersona,
      dealOwners,
      dealStages,
      ticketStages,
      customproperties,
      customObjects,
    });
    return super.accountConfig(account);
  }
}
