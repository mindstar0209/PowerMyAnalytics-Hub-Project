import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

export class HubspotConnectorScheduler extends ConnectorScheduler {
  tasksManagementParallelCounter = 4;
}
