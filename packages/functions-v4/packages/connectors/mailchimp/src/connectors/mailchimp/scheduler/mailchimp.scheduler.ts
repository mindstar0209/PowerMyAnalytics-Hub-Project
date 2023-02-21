import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

export class MailchimpConnectorScheduler extends ConnectorScheduler {
  accountParallelCounter = 10;
}
