import {TemplatesScheduler} from './templates.scheduler';

module.exports = {
  templates: new TemplatesScheduler().exports()
};