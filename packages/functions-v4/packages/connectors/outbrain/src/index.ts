import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {OutbrainConnector} from './connectors/outbrain/outbrain.connector';

export const outbrain = new OutbrainConnector(database(), firestore(), auth()).exports();
