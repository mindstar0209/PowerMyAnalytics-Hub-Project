import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

export class TikTokConnectorScheduler extends ConnectorScheduler {
  // TikTok rate limits controlled by the API lock, but we want to also spread the tasks using the scheduler rate limits management.
  maxConcurrentDispatches = 20;
  maxDispatchesPerSecond = 10;
}
