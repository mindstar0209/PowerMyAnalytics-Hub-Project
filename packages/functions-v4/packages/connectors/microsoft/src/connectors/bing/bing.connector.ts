import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {MicrosoftProvider} from '../../provider/microsoft.provider';
import {BingConnectorConfig} from './config/bing.config';
import {BingConnectorSchema} from './schema/bing.schema';
import {MicrosoftAccount} from '../../microsoft.account';
import {BingCompetitionReport} from './reports/competition.report';
import {BingAccountReport} from './reports/account.report';
import {BingSearchReport} from './reports/search.report';
import {BingKeywordsReport} from './reports/keywords.report';
import {BingAdGroupsReport} from './reports/adgroups.report';
import {BingAdsReport} from './reports/ads.report';
import {BingGoalsReport} from './reports/goals.report';
import {BingProductsReport} from './reports/products.report';
import {BingAdExtensionReport} from './reports/adextension.report';
import {BingDsaReport} from './reports/dsa.report';
import {BingCampaignsReport} from './reports/campaigns.report';
import {BingCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
import {BingAdGroupsDimensionsReport} from './reports/adgroups_dimensions.report';
import {BingAdsDimensionsReport} from './reports/ads_dimensions.report';
import {BingKeywordsDimensionsReport} from './reports/keywords_dimensions.report';
import {BingDemographicsReport} from './reports/demographics.report';
import {BingDemographicsProfessionalReport} from './reports/demographics_professional.report';
import {BingGeographicReport} from './reports/geographic.report';
import {Storage} from '@google-cloud/storage';

export class BingConnector extends Connector<MicrosoftAccount> {
  type = 'bing';

  provider = new MicrosoftProvider();
  metadata = new Metadata(this.type, 'Microsoft Advertising');

  config = new BingConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = BingConnectorSchema;
  secrets = ['BING_CLIENT_SECRET', 'BING_DEVELOPER_TOKEN'];

  reports = [
    new BingAdGroupsDimensionsReport(),
    new BingKeywordsDimensionsReport(),
    new BingAdsDimensionsReport(),
    new BingCampaignsDimensionsReport(),
    new BingAccountReport(),
    new BingCampaignsReport(),
    new BingAdGroupsReport(),
    new BingAdsReport(),
    new BingKeywordsReport(),
    new BingSearchReport(),
    new BingGoalsReport(),
    new BingProductsReport(),
    new BingAdExtensionReport(),
    new BingDsaReport(),
    new BingDemographicsReport(),
    new BingDemographicsProfessionalReport(),
    new BingGeographicReport(),
    new BingCompetitionReport(),
  ];

  dataStudioConfig = {
    sourceNames: ['MICROSOFT_ADS'],
    appsScriptId: '1fYqo6gOzy8Vi6ukB0i-fDivxnxtUMG9c-NrOHRMvNcP2JVkLSyctcjXI',
    deploymentId: 'AKfycbxyQIOsJTY3AmVg2dsDjcg7l0X68d18s_c3_eiB6otK9lHY6136aVYgreFRigSM1ZE',
    templateId: '0a6d92e1-89c8-4292-8d81-543b55dae451',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
