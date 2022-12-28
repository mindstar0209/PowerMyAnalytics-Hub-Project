import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {AdRollConnector} from './connectors/adroll/adroll.connector';

export const adroll = new AdRollConnector(database(), firestore(), auth()).exports();
