import {TemplatesScheduler} from './templates.scheduler';
import {database, firestore, storage} from '@pma-functions/core/src/firebase';

module.exports = {
  templates: new TemplatesScheduler(database(), firestore(), (<any>storage()).bucket()).exports(),
};
