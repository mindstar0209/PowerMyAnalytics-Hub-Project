import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {TheTradeDeskAuth} from './auth/thetradedesk.auth';

const providerAuth = new TheTradeDeskAuth();

import {TheTradeDeskConnector} from './connectors/thetradedesk/thetradedesk.connector'; // TODO move up to imports
const thetradedeskConnector = new TheTradeDeskConnector(database(), firestore(), auth(), storage());
const thetradedeskConnectorScheduler = new ConnectorScheduler(
  thetradedeskConnector,
  database(),
  firestore(),
  storage()
);

export const thetradedesk: Dictionary = {
  auth: providerAuth.exports(),

  http: thetradedeskConnector.exports(),
  scheduler: thetradedeskConnectorScheduler.exports(),
};
