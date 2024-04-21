import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {VALID_MEMORY_OPTIONS} from 'firebase-functions';

export class TwitterAnalyticsConnectorScheduler extends ConnectorScheduler {
  memory: (typeof VALID_MEMORY_OPTIONS)[number] = '2GB';
}
