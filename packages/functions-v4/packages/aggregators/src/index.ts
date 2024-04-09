import {AggregatorsScheduler} from './aggregators.scheduler';
import {database, firestore, storage} from '@pma-functions/core/src/firebase';

module.exports = {
  aggregators: new AggregatorsScheduler(database('scheduler'), firestore(), storage()).exports(),
};
