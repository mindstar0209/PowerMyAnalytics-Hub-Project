import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {ShipStationConnector} from './connectors/shipstation/shipstation.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {ShipStationAuth} from './auth/shipstation.auth';

const providerAuth = new ShipStationAuth();

const shipstationConnector = new ShipStationConnector(database(), firestore(), auth(), storage());
const shipstationConnectorScheduler = new ConnectorScheduler(shipstationConnector, database('scheduler'), firestore(), storage());

export const shipstation = {
  auth: providerAuth.exports(),

  http: shipstationConnector.exports(),
  scheduler: shipstationConnectorScheduler.exports(),
};
