import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {ShipStationAuth} from '../auth/shipstation.auth';
import {ShipStationAccount} from '../shipstation.account';

export class ShipStationProvider extends Provider<ShipStationAccount> {
  type = 'shipstation';

  metadata = new Metadata(this.type, 'ShipStation', new MetadataColor('#111111', 'white'));
  auth = new ShipStationAuth();
}
