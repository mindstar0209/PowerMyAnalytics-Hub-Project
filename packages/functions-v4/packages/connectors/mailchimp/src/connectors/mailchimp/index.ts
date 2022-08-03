import {MailchimpConnector} from './mailchimp.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

const mailchimpConnector = new MailchimpConnector(database(), firestore(), auth());
const mailchimpScheduler = new ConnectorScheduler(mailchimpConnector, database(), firestore(), storage());

module.exports = {
  ...mailchimpConnector.exports(),
  ...mailchimpScheduler.exports(),
};
