import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {AdRollAuth} from '../auth/adroll.auth';
import {AdRollAccount} from '../adroll.account';

export class AdRollProvider extends Provider<AdRollAccount> {
  type = 'adroll';

  metadata = new Metadata(this.type, 'AdRoll', new MetadataColor('#2C9FDD', 'white'), {logo: 'a_droll'});
  auth = new AdRollAuth();
}
