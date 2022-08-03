import {MailchimpConnector} from './mailchimp.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('Mailchimp Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  const context: {connector: MailchimpConnector} = {} as any;

  beforeEach(() => {
    context.connector = new MailchimpConnector(testEnvironment.database, testEnvironment.firestore);
  });

  testConnector(context);
});
