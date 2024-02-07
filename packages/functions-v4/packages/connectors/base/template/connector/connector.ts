import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {__PROVIDER_NAME__Provider} from '../../provider/__PROVIDER_TYPE__.provider';
import {__CONNECTOR_NAME__ConnectorConfig} from './config/__CONNECTOR_TYPE__.config';
__CONNECTOR_SCHEMA_IMPORT__

import {__PROVIDER_NAME__Account} from '../../__PROVIDER_TYPE__.account';
__CONNECTOR_REPORTS_IMPORT__
import {Storage} from '@google-cloud/storage';

export class __CONNECTOR_NAME__Connector extends Connector<__PROVIDER_NAME__Account> {
  type = '__CONNECTOR_TYPE__';

  provider = new __PROVIDER_NAME__Provider();
  metadata = new Metadata(this.type, '__CONNECTOR_TITLE__'__ADDITIONAL_CONNECTOR_METADATA__);

  config = new __CONNECTOR_NAME__ConnectorConfig();

  customSchema = require('./schema/schema.json');
  __CONNECTOR_SCHEMA_CLASS__
  __CONNECTOR_SECRETS__

  reports = [
    __CONNECTOR_REPORTS__
  ];

  dataStudioConfig = __DATA_STUDIO_CONFIG__;

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}