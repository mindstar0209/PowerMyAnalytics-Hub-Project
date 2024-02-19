import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {TaboolaProvider} from '../../provider/taboola.provider';
import {TaboolaConnectorConfig} from './config/taboola.config';
import {TaboolaConnectorSchema} from './schema/taboola.schema';
import {TaboolaAccount} from '../../taboola.account';
import {TaboolaSummaryCampaignsReport} from './reports/summary_campaigns.report';
import {TaboolaCampaignsReport} from './reports/campaigns.report';
import {TaboolaSummaryCountriesReport} from './reports/summary_countries.report';
import {TaboolaSummarySitesReport} from './reports/summary_sites.report';
import {TaboolaSummaryPlatformsReport} from './reports/summary_platforms.report';
import {TaboolaSummaryAudienceReport} from './reports/summary_audience.report';
import {TaboolaTopContentReport} from './reports/top_content.report';
import {Storage} from '@google-cloud/storage';

export class TaboolaConnector extends Connector<TaboolaAccount> {
  type = 'taboola';

  provider = new TaboolaProvider();
  metadata = new Metadata(this.type, 'Taboola');

  config = new TaboolaConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = TaboolaConnectorSchema;

  reports = [
    new TaboolaSummaryCampaignsReport(),
    new TaboolaCampaignsReport(),
    new TaboolaSummaryCountriesReport(),
    new TaboolaSummarySitesReport(),
    new TaboolaSummaryPlatformsReport(),
    new TaboolaSummaryAudienceReport(),
    new TaboolaTopContentReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1XsvnAhnp7l3X5Ie4A3YrybTtkLCgB46ISYDcjQBXkb54g7T3JsOjtSGl',
    deploymentId: 'AKfycbz4NefnulCw90uuptalLGof2RYfsxKj1jArYGC6SAcYfuD-Slgz_3AjvY5XnW_YZCY',
    templateId: '6887acce-f08a-4d5b-b7df-08604821b425',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
