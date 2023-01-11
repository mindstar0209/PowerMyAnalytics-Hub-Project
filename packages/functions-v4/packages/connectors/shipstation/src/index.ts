import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {ShipStationConnector} from './connectors/shipstation/shipstation.connector';

export const shipstation = new ShipStationConnector(database(), firestore(), auth()).exports();
