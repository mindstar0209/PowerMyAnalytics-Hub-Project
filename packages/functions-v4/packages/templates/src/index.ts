import {TemplatesScheduler} from './templates.scheduler';
import {admin} from '@pma-functions/core/src/firebase';

module.exports = {
  templates: new TemplatesScheduler(admin.database(), admin.storage()).exports()
};