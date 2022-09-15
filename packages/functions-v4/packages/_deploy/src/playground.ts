import {database, firestore, storage} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
//import {MonitoringScheduler} from '@pma-functions/monitoring/src/monitoring.scheduler';
//import {SchemaMonitor} from '@pma-functions/monitoring/src/monitors/schema.monitor';
import {DummyDataMonitor} from '@pma-functions/monitoring/src/monitors/dummy-data.monitor';

// firebase deploy --only="functions:monitoring-stateUpdate,functions:monitoring-periodicJobs"

/*
Monitoring errors:

1. Database is not available Unknown column 'page' in 'field list'
  REPLACE INTO `pma-meta`.`jobs_tasks` (`jobId`, `date`, `type`, `start`, `end`, `page`, `async`) VALUES (473180481, '2022-09-14 00:05:53', 'dummy', NULL, NULL, NULL, NULL)

2. Missing monitor for type 'undefined'

3. TypeError: Cannot read properties of null (reading 'failed')
    at MonitoringScheduler.wrapFailed (/workspace/lib/index.js:278315:31)
    at MonitoringScheduler.stateUpdate (/workspace/lib/index.js:278375:25)
    at runMicrotasks (<anonymous>)
    at processTicksAndRejections (node:internal/process/task_queues:96:5)

    TypeError: Cannot read properties of null (reading 'collection')
    at MonitoringScheduler.getTaskEntity (/workspace/lib/index.js:278274:19)
    at MonitoringScheduler.wrapRun (/workspace/lib/index.js:278285:37)
    at MonitoringScheduler.stateUpdate (/workspace/lib/index.js:278373:25)
    at processTicksAndRejections (node:internal/process/task_queues:96:5)
    
4. bing: when field lists multiple tables, it is really only in 1 table. E.G. ImpressionSharePercent
    facebook_ads: ditto (actions_add_payment_info)
*/

/*
SELECT * FROM `jobs`
where type = 'monitoring' and subType = 'dummy'
order by id desc
*/

servicesInitFirebase(firestore());

async function main() {
  // Get period jobs to run for current minute
  // const scheduler = new MonitoringScheduler(database(), firestore(), storage());
  // const tasks = await scheduler.periodicJobs();
  // const tasksValid = tasks.filter(scheduler.isValidTask.bind(scheduler), true);
  // console.log('Tasks all:', tasks);
  // console.log('Tasks valid:', tasksValid);

  // const monitorSchema = new SchemaMonitor((<any>storage()).bucket());
  // await monitorSchema.monitor({query: {connectorType: 'facebook_ads'}} as any);

  const monitorDummy = new DummyDataMonitor(database());
  await monitorDummy.monitor({query: {connectorType: 'bing'}} as any);
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
