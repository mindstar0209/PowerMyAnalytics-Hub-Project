import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {CriteoConnector} from './connectors/criteo/criteo.connector';

export const criteo = new CriteoConnector(database(), firestore(), auth()).exports();
