import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {PinterestProvider} from '../../provider/pinterest.provider';
import {PinterestAdsConnectorConfig} from './config/pinterest_ads.config';
import {PinterestAdsConnectorSchema} from './schema/pinterest_ads.schema';

import {PinterestAccount} from '../../pinterest.account';
import {PinterestAdsCampaignsReport} from './reports/campaigns.report';
import {PinterestAdsAdGroupsReport} from './reports/ad_groups.report';
import {PinterestAdsAdsReport} from './reports/ads.report';
import {PinterestAdsAnalyticsAdvertiserReport} from './reports/analytics_advertiser.report';
import {PinterestAdsAnalyticsCampaignsReport} from './reports/analytics_campaigns.report';
import {PinterestAdsAnalyticsAdgroupsReport} from './reports/analytics_adgroups.report';
import {PinterestAdsAnalyticsReport} from './reports/analytics.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TikTokAccount, TikTokSubAccount} from '@pma-functions/connectors-tiktok/src/tiktok.account';

export class PinterestAdsConnector extends Connector<PinterestAccount> {
  type = 'pinterest_ads';

  provider = new PinterestProvider();
  metadata = new Metadata(this.type, 'Pinterest Ads');

  config = new PinterestAdsConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = PinterestAdsConnectorSchema;
  secrets = ['PINTEREST_CLIENT_SECRET'];

  reports = [
    new PinterestAdsAnalyticsAdvertiserReport(),
    new PinterestAdsAnalyticsCampaignsReport(),
    new PinterestAdsAnalyticsAdgroupsReport(),
    new PinterestAdsAnalyticsReport(),
    new PinterestAdsCampaignsReport(),
    new PinterestAdsAdGroupsReport(),
    new PinterestAdsAdsReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1aKJ39L9SobAI-TTURbnfX7mj5_eSBUC3HJMRCaeJTUMw65rQ-rfoSdsi',
    deploymentId: 'AKfycbyXwkZCuW8YOjNrOJaPs1kQ6Xx8j3Baur08VbumE7pcHxt92AkaZZGvAu56z04K2uSi',
    templateId: 'ca1907b3-79af-4a81-8e19-ce1ef43a82b6',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }

  async formatReportData(data: Dictionary[], account?: TikTokAccount, config?: any) {
    if (account && config && config.fields.includes('currency')) {
      const allAccounts: TikTokSubAccount[] = account.advertisers || [];

      const currencies: Dictionary = {};
      allAccounts.map(a => (currencies[a.id] = a.currency));

      data.forEach(datum => (datum['currency'] = currencies[datum['advertiser_id']]));
    }

    return data;
  }
}
