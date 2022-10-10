import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {AdRollProvider} from '../../provider/adroll.provider';
import {AdRollConnectorConfig} from './config/adroll.config';
import {AdRollConnectorSchema} from './schema/adroll.schema';

import {AdRollAccount} from '../../adroll.account';
import {AdRollAdvertisablesReport} from './reports/advertisables.report';
import {AdRollCampaignsReport} from './reports/campaigns.report';
import {AdRollAdsReport} from './reports/ads.report';
import {AdRollDomainReport} from './reports/domain.report';

export class AdRollConnector extends Connector<AdRollAccount> {
  type = 'adroll';

  provider = new AdRollProvider();
  metadata = new Metadata(this.type, 'AdRoll');

  config = new AdRollConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = AdRollConnectorSchema;
  secrets = ['ADROLL_CLIENT_SECRET'];

  reports = [
    new AdRollAdvertisablesReport(),
    new AdRollCampaignsReport(),
    new AdRollAdsReport(),
    new AdRollDomainReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1y1lZcM1Dg6WNYj4GpNRY-InT3X6gyqx8vCTAWxbDxrvWp2tYh4TrzsNn',
    deploymentId: 'AKfycbytWKWQzdmjgGipCu5iIiVAmsww5sNqdbKDT8km2HjduAzDL8RbhR8',
    templateId: '59d86a1a-4bc2-45fa-bd98-2ce31f1150b2',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}
