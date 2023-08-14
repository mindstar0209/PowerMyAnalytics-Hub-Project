import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {HubspotAuth} from '../auth/hubspot.auth';
import {HubspotAccount} from '../hubspot.account';

export class HubspotProvider extends Provider<HubspotAccount> {
  type = 'hubspot';

  metadata = new Metadata(this.type, 'HubSpot', new MetadataColor('#ff6f69', 'black'));
  auth = new HubspotAuth();
}
