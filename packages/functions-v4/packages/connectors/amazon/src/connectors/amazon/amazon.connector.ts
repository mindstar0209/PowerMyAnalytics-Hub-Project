import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {AmazonProvider} from '../../provider/amazon.provider';
import {AmazonConnectorConfig} from './config/amazon.config';
import {AmazonConnectorSchema} from './schema/amazon.schema';
import {AmazonAdsAccount} from '../../amazon.account';
import {AmazonPerformanceCampaignsReport} from './reports/performance_campaigns.report';
import {AmazonPerformanceAdGroupsReport} from './reports/performance_adGroups.report';
import {AmazonPerformanceProductAdsReport} from './reports/performance_productAds.report';
import {AmazonPerformanceAdsReport} from './reports/performance_ads.report';
import {AmazonPerformanceKeywordsReport} from './reports/performance_keywords.report';
import {AmazonCampaignsReport} from './reports/campaigns.report';
import {AmazonAdGroupsReport} from './reports/adGroups.report';
import {AmazonPerformancePlacementReport} from './reports/performance_placement.report';
import {AmazonPerformanceAsinsReport} from './reports/performance_asins.report';
import {AmazonPerformanceTargetsReport} from './reports/performance_targets.report';
import {Storage} from '@google-cloud/storage';

export class AmazonConnector extends Connector<AmazonAdsAccount> {
  type = 'amazon';

  provider = new AmazonProvider();
  metadata = new Metadata(this.type, 'Amazon Ads', this.provider.metadata.color, {websiteType: 'amazon-ads'});

  config = new AmazonConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = AmazonConnectorSchema;
  secrets = ['AMAZON_CLIENT_SECRET'];

  reports = [
    new AmazonPerformanceCampaignsReport(),
    new AmazonPerformanceAdGroupsReport(),
    new AmazonPerformanceProductAdsReport(),
    new AmazonPerformanceAdsReport(),
    new AmazonPerformanceKeywordsReport(),
    new AmazonCampaignsReport(),
    new AmazonAdGroupsReport(),
    new AmazonPerformancePlacementReport(),
    new AmazonPerformanceAsinsReport(),
    new AmazonPerformanceTargetsReport(),
  ];

  // TODO implement
  // googleAnalyticsConfig = {
  //   // only campaign level include all the campaign types https://advertising.amazon.com/API/docs/en-us/concepts/reporting/report-types#availability-by-ad-type
  //   date: [this.dateColumn],
  //   campaign: ['campaignName'],
  //   adCost: ['cost'],
  //   adClicks: ['clicks'],
  //   impressions: ['impressions'],
  // };

  dataStudioConfig = {
    sourceNames: ['AMAZON_ADS'],
    appsScriptId: '1oB9eaXnPwmOu8ekAyyZpxv5Tqwc5F7KqhQbVVDzp-B6Svtal5HeU2AWn',
    deploymentId: 'AKfycbx2nYZLvTT2Qg1Kg6h-HMPRbk2ss5n8-rouvMDFxNN7_GLnVbhN8gI',
    templateId: 'ce06c8cd-d0db-4ebe-bb21-5943885aab3b', // owner: dev1@powermyanalytics.com
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
