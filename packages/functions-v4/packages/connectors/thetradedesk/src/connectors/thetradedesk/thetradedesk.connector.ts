import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {TheTradeDeskProvider} from '../../provider/thetradedesk.provider';
import {TheTradeDeskConnectorConfig} from './config/thetradedesk.config';
import {TheTradeDeskAccount} from '../../thetradedesk.account';
import {Storage} from '@google-cloud/storage';
import {TheTradeDeskCampaignsReport} from './reports/campaigns.report';
import {TheTradeDeskAdGroupsReport} from './reports/adgroups.report';
import {TheTradeDeskAudiencesReport} from './reports/audience.report';
import {TheTradeDeskCreativesReport} from './reports/creatives.report';
import {TheTradeDeskInsightsReport} from './reports/insights.report';

export class TheTradeDeskConnector extends Connector<TheTradeDeskAccount> {
  type = 'thetradedesk';

  provider = new TheTradeDeskProvider();
  metadata = new Metadata(this.type, 'The Trade Desk');

  config = new TheTradeDeskConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [
    new TheTradeDeskCampaignsReport(),
    new TheTradeDeskAdGroupsReport(),
    new TheTradeDeskCreativesReport(),
    new TheTradeDeskAudiencesReport(),
    new TheTradeDeskInsightsReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1qZ0jljx8oHgvJo8GR8kiWFmZUcmvtCYtmgkQHHjPz6F9tUnP-BNixVpH',
    deploymentId: 'AKfycbyjf6DP6s9T2RszJMVAoAusek0qyRcp7d1O4OuBpm01pLEFNADwQskx1W6omIlbItIS',
    templateId: 'a4bfb9ef-c4c3-48f5-aef6-4c18278c7624',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
