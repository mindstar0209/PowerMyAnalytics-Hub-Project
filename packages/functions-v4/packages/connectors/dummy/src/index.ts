import {DummyConnector} from './connector/dummy.connector';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

export const dummy = new DummyConnector(database(), firestore(), auth()).exports();
