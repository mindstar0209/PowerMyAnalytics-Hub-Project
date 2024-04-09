import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {TheTradeDeskAuth} from './auth/thetradedesk.auth';
import {TheTradeDeskConnector} from './connectors/thetradedesk/thetradedesk.connector';

const providerAuth = new TheTradeDeskAuth();

const thetradedeskConnector = new TheTradeDeskConnector(database(), firestore(), auth(), storage());
const thetradedeskConnectorScheduler = new ConnectorScheduler(
  thetradedeskConnector,
  database('scheduler'),
  firestore(),
  storage()
);

export const thetradedesk: Dictionary = {
  auth: providerAuth.exports(),

  http: thetradedeskConnector.exports(),
  scheduler: thetradedeskConnectorScheduler.exports(),
};
