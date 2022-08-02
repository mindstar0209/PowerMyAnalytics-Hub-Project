import {MonitoringScheduler} from './monitoring.scheduler';
import {database, firestore, storage} from '@pma-functions/core/src/firebase';

module.exports = {
  monitoring: new MonitoringScheduler(database(), firestore(), storage()).exports(),
};
