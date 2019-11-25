import {BingConnector} from './bing/bing.connector';
import {MicrosoftOAuthProvider} from './bing/bing.oauth';

export const ProvidersList = [
  new MicrosoftOAuthProvider()
];

export const ConnectorsList = [
  new BingConnector()
];
