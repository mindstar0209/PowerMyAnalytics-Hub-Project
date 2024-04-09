import {DbScheduler} from './db.scheduler';
import {database, firestore, storage} from '@pma-functions/core/src/firebase';

module.exports = {
  db: new DbScheduler(database('scheduler'), firestore(), storage()).exports(),
};
