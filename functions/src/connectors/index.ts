import {BingConnector} from './bing/bing.connector';
import {MicrosoftProvider} from './bing/bing.provider';

export const ProvidersList = [
  new MicrosoftProvider()
];

export const ConnectorsList = [
  new BingConnector()
];
