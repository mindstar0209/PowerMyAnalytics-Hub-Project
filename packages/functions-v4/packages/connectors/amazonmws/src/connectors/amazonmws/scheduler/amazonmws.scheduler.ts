import {
  ConnectorReportTask,
  ConnectorScheduler,
} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import type * as admin from 'firebase-admin';
import {VALID_MEMORY_OPTIONS} from 'firebase-functions';

export class AmazonMWSConnectorScheduler extends ConnectorScheduler {
  restoreWait = 60000; // Restore rate - One create report request every 60 seconds

  memory: (typeof VALID_MEMORY_OPTIONS)[number] = '2GB';

  // Optimal solution will be to wait 60sec for report create and 2sec for report status check, but only with adding a lock for the download report 60sec rate limit
  async canRun(task: ConnectorReportTask, manageRef: admin.database.Reference) {
    if (task.type === 'fees' || task.type === 'inventory_events_FBA') {
      return true;
    }
    let canRun = true;

    const ref = manageRef.child(task.refId);
    await ref.transaction(lock => {
      const currentTime = Date.now();
      if (!lock || currentTime - this.restoreWait > lock.time) {
        return {time: currentTime};
      } else {
        task.scheduleDelaySeconds = (lock ? this.restoreWait - (currentTime - lock.time) : this.restoreWait) / 1000;
        canRun = false; // can't run
        return; // Abort transaction
      }
    });

    return canRun;
  }
}
