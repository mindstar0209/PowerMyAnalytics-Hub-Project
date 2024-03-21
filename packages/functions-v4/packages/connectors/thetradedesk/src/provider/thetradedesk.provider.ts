import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {TheTradeDeskAuth} from '../auth/thetradedesk.auth';
import {TheTradeDeskAccount} from '../thetradedesk.account';

export class TheTradeDeskProvider extends Provider<TheTradeDeskAccount> {
  type = 'thetradedesk';

  metadata = new Metadata(this.type, 'The Trade Desk', new MetadataColor('#0099F9', 'white'));
  auth = new TheTradeDeskAuth();
}
