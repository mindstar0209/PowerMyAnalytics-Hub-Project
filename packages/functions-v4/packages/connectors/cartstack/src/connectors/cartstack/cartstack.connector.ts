import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {CartStackProvider} from '../../provider/cartstack.provider';
import {CartStackConnectorConfig} from './config/cartstack.config';

import {CartStackAccount} from '../../cartstack.account';
import {CartStackSitesReport} from './reports/sites.report';
import {CartStackOrdersReport} from './reports/orders.report';
import {Storage} from '@google-cloud/storage';

export class CartStackConnector extends Connector<CartStackAccount> {
  type = 'cartstack';

  provider = new CartStackProvider();
  metadata = new Metadata(this.type, 'CartStack');

  config = new CartStackConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [new CartStackSitesReport(), new CartStackOrdersReport()];

  dataStudioConfig = {
    appsScriptId: '17aZbo-8iwOWfFuiANKM7tHsdM7Ss-tkLrEv5F-r3MUjMzjEqk48pc-T0',
    deploymentId: 'AKfycbwR8jy5ilri4LENMrSIXPfc6rN7UNs4KXU4NfkAQISnY0XyAhFa3-CAFVz7GtOwOvg',
    templateId: '44130281-be1f-4b8b-b3e7-6fd148910d61',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
