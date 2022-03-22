import {MailchimpConnector} from './mailchimp.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {admin} from '@pma-functions/core/src/firebase';

const mailchimpConnector = new MailchimpConnector();
const mailchimpScheduler = new ConnectorScheduler(admin.database(), admin.storage(), mailchimpConnector);

module.exports = {
  ...mailchimpConnector.exports(),
  ...mailchimpScheduler.exports(),
};
