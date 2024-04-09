import {database, firestore, storage} from '@pma-functions/core/src/firebase';
import {TemplatesScheduler} from './templates.scheduler';

module.exports = {
  templates: new TemplatesScheduler(database('scheduler'), firestore(), storage()).exports(),
};
