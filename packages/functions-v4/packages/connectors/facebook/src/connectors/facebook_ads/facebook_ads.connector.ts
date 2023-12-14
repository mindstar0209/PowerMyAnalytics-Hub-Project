import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {FacebookAdsProvider} from '../../provider/facebook.provider';
import {FacebookAdsConnectorConfig} from './config/facebook_ads.config';
import {FacebookAdsConnectorSchema} from './schema/facebook_ads.schema';

import {FacebookAdsAccount} from '../../facebook.account';
import {FacebookAdsAccountInsightsReport} from './reports/account_insights.report';
import {FacebookAdsCampaignInsightsReport} from './reports/campaign_insights.report';
import {FacebookAdsInsightsReport} from './reports/insights.report';
import {FacebookAdsCampaignsReport} from './reports/campaigns.report';
import {FacebookAdsAdsetsReport} from './reports/adsets.report';
import {FacebookAdsPixelsListReport} from './reports/pixels_list.report';
import {FacebookAdsPixelsDataReport} from './reports/pixels_data.report';
import {FacebookAdsCreativesReport} from './reports/creatives.report';
import {FacebookAdsAdsReport} from './reports/ads.report';
import {FacebookAdsImagesReport} from './reports/images.report';

export class FacebookAdsConnector extends Connector<FacebookAdsAccount> {
  type = 'facebook_ads';

  provider = new FacebookAdsProvider();
  metadata = new Metadata(this.type, 'Facebook Ads');

  config = new FacebookAdsConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = FacebookAdsConnectorSchema;
  secrets = ['FACEBOOK_CLIENT_SECRET'];

  reports = [
    new FacebookAdsAccountInsightsReport(),
    new FacebookAdsCampaignInsightsReport(),
    new FacebookAdsInsightsReport(),
    new FacebookAdsCampaignsReport(),
    new FacebookAdsAdsetsReport(),
    new FacebookAdsPixelsListReport(),
    new FacebookAdsPixelsDataReport(),
    new FacebookAdsCreativesReport(),
    new FacebookAdsAdsReport(),
    new FacebookAdsImagesReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1H9nNd4uOXd_nRm42vDjx_v6dwrNRyBTqcZzew0UqMeW8wenviNRT6Wwf',
    deploymentId: 'AKfycbxGg02Gvr4mgqIEGf1sa2eyflhgVSZ_yBvfTqJ0udF7C_oKsrrxBUc',
    templateId: '4d67bdcf-f9e9-4eea-a2a7-365296c21945',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}
