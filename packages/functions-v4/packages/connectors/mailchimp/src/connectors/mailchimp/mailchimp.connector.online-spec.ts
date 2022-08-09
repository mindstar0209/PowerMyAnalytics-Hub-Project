import {MailchimpConnector} from './mailchimp.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Mailchimp Connector', () => {
  const context: any = {
    connector: new MailchimpConnector(database(), firestore(), auth()),
    accountId: 'mailchimp-70467269',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
