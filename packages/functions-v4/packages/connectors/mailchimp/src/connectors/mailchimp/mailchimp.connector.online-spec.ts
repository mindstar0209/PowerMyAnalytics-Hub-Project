import {MailchimpConnector} from './mailchimp.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('Mailchimp Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  const context: any = {
    connector: new MailchimpConnector(testEnvironment.database, testEnvironment.firestore),
    accountId: 'mailchimp-70467269',
  };

  testConnectorOnline(context);
});
