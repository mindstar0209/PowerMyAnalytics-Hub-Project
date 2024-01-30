import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {TikTokProvider} from '../../provider/tiktok.provider';
import {TikTokConnectorConfig} from './config/tiktok.config';
import {TikTokConnectorSchema} from './schema/tiktok.schema';
import {TikTokAccount, TikTokSubAccount} from '../../tiktok.account';
import {TikTokCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
import {TikTokAdsgroupsDimensionsReport} from './reports/adsgroups_dimensions.report';
import {TikTokAdsDimensionsReport} from './reports/ads_dimensions.report';
import {TikTokAdsReport} from './reports/ads.report';
import {TikTokAdsAgeGenderReport} from './reports/ads_age_gender.report';
import {TikTokAdsCountryCodeReport} from './reports/ads_country_code.report';
import {TikTokAdsPlatformReport} from './reports/ads_platform.report';
import {TikTokAdsPlacementReport} from './reports/ads_placement.report';
import {TikTokBalanceReport} from './reports/balance.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {Storage} from '@google-cloud/storage';

export class TikTokConnector extends Connector<TikTokAccount> {
  type = 'tiktok';

  provider = new TikTokProvider();
  metadata = new Metadata(this.type, 'TikTok Ads');

  config = new TikTokConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = TikTokConnectorSchema;
  secrets = ['TIKTOK_CLIENT_SECRET'];

  reports = [
    new TikTokCampaignsDimensionsReport(),
    new TikTokAdsgroupsDimensionsReport(),
    new TikTokAdsDimensionsReport(),
    new TikTokAdsReport(),
    new TikTokAdsAgeGenderReport(),
    new TikTokAdsCountryCodeReport(),
    new TikTokAdsPlatformReport(),
    new TikTokAdsPlacementReport(),
    new TikTokBalanceReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1EdqKC4cyTwel2LrOioaaUW-CWp-HhvKYdr9asfMIM2Rqhs2SXm93-gCY',
    deploymentId: 'AKfycbwPPMPObMT5pbSDZqV4vFOdbWt-Bl2Wa4AtE9zmgX7MOQoktSMMOFVDAeTDejSCNxU',
    templateId: 'fa79f58c-29b0-4563-b4a6-f8a49c0c00ec',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }

  async formatReportData(data: Dictionary[], account?: TikTokAccount, config?: any) {
    if (account && config && config.fields.includes('currency')) {
      const allAccounts: TikTokSubAccount[] = account.advertisers || [];

      const currencies: Dictionary = {};
      allAccounts.map(a => (currencies[a.id] = a.currency));

      data.forEach(datum => (datum['currency'] = currencies[datum['account_id']]));
    }

    return data;
  }
}
