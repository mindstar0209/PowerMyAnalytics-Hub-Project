import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {AppleSearchAdsProvider} from '../../provider/applesearchads.provider';
import {AppleSearchAdsConnectorConfig} from './config/applesearchads.config';
import {AppleSearchAdsAccount} from '../../applesearchads.account';
import {AppleSearchAdsCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
import {AppleSearchAdsAdGroupsDimensionsReport} from './reports/adgroups_dimensions.report';
import {AppleSearchAdsAdsDimensionsReport} from './reports/ads_dimensions.report';
import {AppleSearchAdsCampaignsReport} from './reports/campaigns.report';
import {AppleSearchAdsAdGroupsReport} from './reports/adgroups.report';
import {AppleSearchAdsKeywordsReport} from './reports/keywords.report';
import {AppleSearchAdsSearchtermsReport} from './reports/searchterms.report';
import {Storage} from '@google-cloud/storage';
import {AppleSearchAdsAdsReport} from './reports/ads.report';

export class AppleSearchAdsConnector extends Connector<AppleSearchAdsAccount> {
  type = 'applesearchads';
  provider = new AppleSearchAdsProvider();
  metadata = new Metadata(this.type, 'Apple Search Ads', this.provider.metadata.color, {
    websiteType: 'apple-search-ads',
  });

  config = new AppleSearchAdsConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [
    new AppleSearchAdsCampaignsDimensionsReport(),
    new AppleSearchAdsAdGroupsDimensionsReport(),
    new AppleSearchAdsAdsDimensionsReport(),
    new AppleSearchAdsCampaignsReport(),
    new AppleSearchAdsAdGroupsReport(),
    new AppleSearchAdsAdsReport(),
    new AppleSearchAdsKeywordsReport(),
    new AppleSearchAdsSearchtermsReport(),
  ];

  dataStudioConfig = {
    sourceNames: ['APPLE_SEARCH_ADS'],
    appsScriptId: '1SKsTaxM6p3wNekavNYBN7In9j88Alu4eGSTITEkZ-ft9Eg_eo7sJDwRG',
    deploymentId: 'AKfycbyPzcfgNCNqEEAPR5_e2cyZt5eKcPrG_O8EzJtl8B7Nm4PsE6kLrs5cUXdh-y6I7_Bd',
    templateId: '2b893642-0452-4386-ad86-595be49eabb0',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
