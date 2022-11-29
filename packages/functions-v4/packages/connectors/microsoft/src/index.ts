import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {BingConnector} from './connectors/bing/bing.connector';

export const bing = new BingConnector(database(), firestore(), auth()).exports();
