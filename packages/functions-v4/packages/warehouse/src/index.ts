import {DbScheduler} from './templates.scheduler';
import {admin} from '@pma-functions/core/src/firebase';

module.exports = {
  db: new DbScheduler(admin.database()).exports()
};