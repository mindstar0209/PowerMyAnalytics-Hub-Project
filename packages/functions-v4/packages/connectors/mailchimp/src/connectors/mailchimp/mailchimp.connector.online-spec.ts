import {MailchimpConnector} from './mailchimp.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('Mailchimp Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  cons