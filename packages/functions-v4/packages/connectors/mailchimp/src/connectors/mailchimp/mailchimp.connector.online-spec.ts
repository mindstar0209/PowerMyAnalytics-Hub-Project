import {MailchimpConnector} from './mailchimp.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';

describe('Mailchimp Connector', () => {
  const context: any = {
    connector: new MailchimpConnector(),
    accountId: 'mailchimp-70467269',
  };

  testConnectorOnline(context);
});
