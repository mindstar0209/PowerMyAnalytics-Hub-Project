import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {GoogleAuth} from './auth/google.auth';
import {GoogleSearchConsoleConnector} from './connectors/google_searchconsole/google_searchconsole.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new GoogleAuth();

export const google: Dictionary = {
  auth: providerAuth.exports(),
};

const googleSearchConsoleConnector = new GoogleSearchConsoleConnector(database(), firestore(), auth(), storage());
const googleSearchConsoleConnectorScheduler = new ConnectorScheduler(
  googleSearchConsoleConnector,
  database('scheduler'),
  firestore(),
  storage()
);

google.searchconsole = {
  http: googleSearchConsoleConnector.exports(),
  scheduler: googleSearchConsoleConnectorScheduler.exports(),
};
