import {DummyConnector} from './connector/dummy.connector';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

const dummyConnector = new DummyConnector(database(), firestore(), auth(), storage());

export const dummy = {
  http: dummyConnector.exports(),
};
