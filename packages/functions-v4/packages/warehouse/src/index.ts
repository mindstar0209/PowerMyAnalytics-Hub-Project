import {DbScheduler} from './db.scheduler';
import {admin} from '@pma-functions/core/src/firebase';

module.exports = {
  db: new DbScheduler(admin.database(), <any>admin.firestore(), <any>admin.storage()).exports(),
};
