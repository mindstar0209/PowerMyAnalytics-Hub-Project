import {MailchimpConnector} from './mailchimp.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';

describe('Mailchimp Connector', () => {
  const context: { connector: MailchimpConnector } = {} as any;

  beforeEach(() => {
    context.connector = new MailchimpConnector();
  });

  testConnector(context);
});
