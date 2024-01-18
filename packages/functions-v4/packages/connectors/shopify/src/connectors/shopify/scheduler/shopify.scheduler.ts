import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

export class ShopifyConnectorScheduler extends ConnectorScheduler {
  accountParallelCounter = 1;
}
