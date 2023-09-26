import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {CampaignMonitorAuth} from '../auth/campaignmonitor.auth';
import {CampaignMonitorAccount} from '../campaignmonitor.account';

export class CampaignMonitorProvider extends Provider<CampaignMonitorAccount> {
  type = 'campaignmonitor';

  metadata = new Metadata(this.type, 'Campaign Monitor', new MetadataColor('#7856ff', 'white'));
  auth = new CampaignMonitorAuth();
}
