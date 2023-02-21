import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {MailchimpConnector} from './connectors/mailchimp/mailchimp.connector';
import {MailchimpAuth} from './auth/mailchimp.auth';
import {MailchimpConnectorScheduler} from './connectors/mailchimp/scheduler/mailchimp.scheduler';

const providerAuth = new MailchimpAuth();

const mailchimpConnector = new MailchimpConnector(database(), firestore(), auth());
const mailchimpConnectorScheduler = new MailchimpConnectorScheduler(
  mailchimpConnector,
  database(),
  firestore(),
  storage()
);

export const mailchimp = {
  auth: providerAuth.exports(),

  mailchimp: {
    http: mailchimpConnector.exports(),
    scheduler: mailchimpConnectorScheduler.exports(),
  },
};
