import {MailchimpConnector} from './mailchimp.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const mailchimpConnector = new MailchimpConnector();
const mailchimpScheduler = new ConnectorScheduler(mailchimpConnector);

module.exports = {
  ...mailchimpConnector.exports(),
  ...mailchimpScheduler.exports(),
};
