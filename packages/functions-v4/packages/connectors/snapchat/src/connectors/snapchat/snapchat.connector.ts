import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {SnapchatProvider} from '../../provider/snapchat.provider';
import {SnapchatConnectorConfig} from './config/snapchat.config';
import {SnapchatConnectorSchema} from './schema/snapchat.schema';
import {SnapchatAccount, SnapchatSubAccount} from '../../snapchat.account';
import {SnapchatStatsReport} from './reports/stats.report';
import {SnapchatStatsCountryReport} from './reports/stats_country.report';
import {SnapchatStatsRegionReport} from './reports/stats_region.report';
import {SnapchatStatsGenderAgeBucketReport} from './reports/stats_gender_age_bucket.report';
import {SnapchatCampaignsReport} from './reports/campaigns.report';
import {SnapchatAdsquadsReport} from './reports/adsquads.report';
import {SnapchatAdsReport} from './reports/ads.report';
import {SnapchatCreativesReport} from './reports/creatives.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {Storage} from '@google-cloud/storage';

export class SnapchatConnector extends Connector<SnapchatAccount> {
  type = 'snapchat';

  provider = new SnapchatProvider();
  metadata = new Metadata(this.type, 'Snapchat Ads');

  config = new SnapchatConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = SnapchatConnectorSchema;
  secrets = ['SNAPCHAT_CLIENT_SECRET'];

  reports = [
    new SnapchatStatsReport(),
    new SnapchatStatsCountryReport(),
    new SnapchatStatsRegionReport(),
    new SnapchatStatsGenderAgeBucketReport(),
    new SnapchatCampaignsReport(),
    new SnapchatAdsquadsReport(),
    new SnapchatAdsReport(),
    new SnapchatCreativesReport(),
  ];

  dataStudioConfig = {
    sourceNames: ['SNAP_ADS'],
    appsScriptId: '1ot7Vz9_u-udvcEKbmUMdhpxS-5jHqiZlaT9RTf_B9ZoKaLxLwwWTUAMJ',
    deploymentId: 'AKfycby4GYbWLHFffVCJemsBODSnz2aCHycxK2Vgx66K7nCuXbSArUFanWAGzWui0ZAxHqLA',
    templateId: 'f7a06eb0-b2b2-45a0-9783-bc8bba97dee1',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }

  async formatReportData(data: Dictionary[], account?: SnapchatAccount, config?: any) {
    if (account && config && config.fields.includes('currency')) {
      const allAccounts: SnapchatSubAccount[] = account.adAccounts || [];

      const currencies: Dictionary = {};
      allAccounts.map(a => (currencies[a.id] = a.currency));

      data.forEach(datum => (datum['currency'] = currencies[datum[this.config.mainKeys[0]]]));
    }

    return data;
  }
}
