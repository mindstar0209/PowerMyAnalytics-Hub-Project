import {MonitoringScheduler} from './monitoring.scheduler';
import {database, firestore, storage} from '@pma-functions/core/src/firebase';

/** TO deploy, add this script to package.json:
 * "gcp-build": "node node_modules/puppeteer/install.js"
 *
 * Be aware that it may create a cache file in functions-v4 (with the puppeteer install)
 * This will cause the build to fail because the upload file is more than 100MB ("Your proposed upload is larger than the maximum object size specified in your Policy Document.")
 * Delete this file before deploying
 **/

module.exports = {
  monitoring: new MonitoringScheduler(database('scheduler'), firestore(), storage()).exports(),
};
