import {DummyConnector} from './connector/dummy.connector';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

const dummyConnector = new DummyConnector(database(), firestore(), auth());

export const dummy = {
  dummy: {
    http: dummyConnector.exports(),
  },
};
