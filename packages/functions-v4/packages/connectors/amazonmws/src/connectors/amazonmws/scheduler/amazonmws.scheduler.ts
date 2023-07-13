import {
  ConnectorReportTask,
  ConnectorScheduler,
} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

export class AmazonMwsConnectorScheduler extends ConnectorScheduler {
  asyncPollingWait = 45000; // Maximum request quota - 10 requests, Restore rate - One request every 45 seconds, Hourly request quota - 80 requests per hour

  canRun(task: ConnectorReportTask, management: any) {
    if (task.type === 'fees') {
      return true;
    }

    const date = management[task.refId] || 0;
    return Date.now() - this.asyncPollingWait > date;
  }
}
