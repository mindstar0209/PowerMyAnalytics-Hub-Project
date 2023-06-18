import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

export class TikTokConnectorScheduler extends ConnectorScheduler {
  accountParallelCounter = 10;
}
