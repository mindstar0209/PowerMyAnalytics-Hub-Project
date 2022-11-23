import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {MailchimpConnector} from './connectors/mailchimp/mailchimp.connector';

export const mailchimp = new MailchimpConnector(database(), firestore(), auth()).exports();
