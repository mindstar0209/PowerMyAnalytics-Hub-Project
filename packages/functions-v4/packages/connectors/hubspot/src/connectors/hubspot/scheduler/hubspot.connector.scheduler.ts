import {
  ConnectorReportTask,
  ConnectorScheduler,
} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import type * as admin from 'firebase-admin';

export class HubspotConnectorScheduler extends ConnectorScheduler {
  tasksManagementParallelCounter = 4;

  async canRun(task: ConnectorReportTask, manageRef: admin.database.Reference): Promise<boolean> {
    if (task.type !== 'deals' && task.type !== 'tickets' && task.type !== 'line_items') {
      return true;
    }

    return super.canRun(task, manageRef);
  }
}
