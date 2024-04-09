import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {AppleSearchAdsAuth} from './auth/applesearchads.auth';

const providerAuth = new AppleSearchAdsAuth();

import {AppleSearchAdsConnector} from './connectors/applesearchads/applesearchads.connector'; // TODO move up to imports
const applesearchadsConnector = new AppleSearchAdsConnector(database(), firestore(), auth(), storage());
const applesearchadsConnectorScheduler = new ConnectorScheduler(
  applesearchadsConnector,
  database('scheduler'),
  firestore(),
  storage()
);

export const applesearchads: Dictionary = {
  auth: providerAuth.exports(),

  http: applesearchadsConnector.exports(),
  scheduler: applesearchadsConnectorScheduler.exports(),
};
