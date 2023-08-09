import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {GoogleAuth} from './auth/google.auth';

const providerAuth = new GoogleAuth();

export const google: Dictionary = {
  auth: providerAuth.exports(),
};

import {GoogleSearchConsoleConnector} from './connectors/google_searchconsole/google_searchconsole.connector'; // TODO move up to imports
const googleSearchconsoleConnector = new GoogleSearchConsoleConnector(database(), firestore(), auth());
const googleSearchconsoleConnectorScheduler = new ConnectorScheduler(
  googleSearchconsoleConnector,
  database(),
  firestore(),
  storage()
);

google.searchconsole = {
  http: googleSearchconsoleConnector.exports(),
  scheduler: googleSearchconsoleConnectorScheduler.exports(),
};
