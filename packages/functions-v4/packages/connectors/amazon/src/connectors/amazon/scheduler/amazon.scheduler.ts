import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {MemoryOption} from 'firebase-functions/lib/v2/options';

export class AmazonConnectorScheduler extends ConnectorScheduler {
  gen2Memory: MemoryOption = "2GiB";
}
