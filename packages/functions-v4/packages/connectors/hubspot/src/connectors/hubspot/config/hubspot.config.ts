import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {HubspotAccount, HubSpotCustomProperty} from '../../../hubspot.account';
import {accountsService} from '@pma-functions/core/src/services';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubspotPropertiesTypes} from '../constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';

export class HubspotConnectorConfig extends ConnectorConfig {
  mainKeys = [];

  async config(account: HubspotAccount): Promise<ConfigItem[]> {
    const client = new HubspotAPIClient(account);

    const contactPersona = await client.contactPersona();
    const dealOwners = await client.dealOwners();
    const dealStages = await client.pipelineStages('deals');
    const ticketStages = await client.pipelineStages('tickets');

    // retrieve "contact", "companies", "deal", "ticket" custom properties
    const customproperties: Dictionary<HubSpotCustomProperty[]> = {};

    await Promise.all(
      Object.entries(HubspotPropertiesTypes).map(async ([type, version]) => {
        const properties = await client.properties(type, version as unknown as string);
        customproperties[type] = properties.custom.map(p => ({
          name: p.name,
          label: p.label,
          description: p.description,
          type: p.type,
        }));
      })
    );

    const customObjects = await client.customObjects(account);

    await accountsService.update(client.id(account), {
      contactPersona,
      dealOwners,
      dealStages,
      ticketStages,
      customproperties,
      customObjects,
    });

    return super.config(account);
  }
}
