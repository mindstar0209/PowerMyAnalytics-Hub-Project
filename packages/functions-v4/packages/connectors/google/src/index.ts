import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {GoogleAuth} from './auth/google.auth';
import {GoogleEventsConnector} from './connectors/google_events/google_events.connector';

const providerAuth = new GoogleAuth();

export const google: Dictionary = {
  auth: providerAuth.exports(),
};

const googleEventsConnector = new GoogleEventsConnector(database(), firestore(), auth());

google.events = {
  http: googleEventsConnector.exports(),
};
