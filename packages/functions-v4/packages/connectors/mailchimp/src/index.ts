import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {MailchimpConnector} from './connectors/mailchimp/mailchimp.connector';
import {MailchimpAuth} from './auth/mailchimp.auth';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new MailchimpAuth();

const mailchimpConnector = new MailchimpConnector(database(), firestore(), auth());
const mailchimpConnectorScheduler = new ConnectorScheduler(mailchimpConnector, database(), firestore(), storage());

export const mailchimp = {
  auth: providerAuth.exports(),

  mailchimp: {
    http: mailchimpConnector.exports(),
    scheduler: mailchimpConnectorScheduler.exports(),
  },
};
