import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {HubspotAccount, HubSpotCustomProperty} from '../../../hubspot.account';
import {accountsService} from '@pma-functions/core/src/services';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubspotPropertiesTypes} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';

export class HubspotConnectorConfig extends ConnectorConfig {
  async config(account: HubspotAccount): Promise<ConfigItem[]> {
    const client = new HubspotAPIClient(account);

    const contactPersona = await client.contactPersona();
    const dealOwners = await client.dealOwners();
    const dealStages = await client.pipelineStages('deals');
    const ticketStages = await client.pipelineStages('tickets');
    const contactStages = await client.contactStages();

    // retrieve "contact", "companies", "deal", "ticket" custom properties
    const customproperties: Dictionary<HubSpotCustomProperty[]> = {};

    await Promise.all(
      Object.entries(HubspotPropertiesTypes).map(async ([type, version]) => {
        const properties = await client.properties(type);
        customproperties[type] = properties.custom.map(p => ({
          name: p.name,
          label: p.label,
          description: p.description,
          type: p.type,
        }));
      })
    );
    const {scopes} = await client.accessAndScopes();
    const customObjects = await client.accountCustomObjects(account);

    await accountsService.update(accountsService.id(account), {
      contactPersona,
      dealOwners,
      dealStages,
      ticketStages,
      customproperties,
      customObjects,
      contactStages,
      scopes,
    });

    return super.config(account);
  }
}
