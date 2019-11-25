import {BingConnector} from './bing/bing.connector';
import {MicrosoftOAuthProvider} from './bing/bing.oauth';
import {MailChimpConnector} from './mailchimp/mailchimp.connector';
import {MailChimpOAuthProvider} from './mailchimp/mailchimp.oauth';

export const ProvidersList = [
  new MicrosoftOAuthProvider(),
  new MailChimpOAuthProvider(),
];

export const ConnectorsList = [
  new BingConnector(),
  new MailChimpConnector()
];
