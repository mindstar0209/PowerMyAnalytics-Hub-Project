import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAuth} from './auth/hubspot.auth';
import {HubspotConnector} from './connectors/hubspot/hubspot.connector';
import {HubspotScheduler} from './scheduler/Hubspot.scheduler';
import {HubspotAPIClient} from './api/hubspot.api';

HubspotAPIClient.rtdb = database();
const providerAuth = new HubspotAuth();
const hubspotConnector = new HubspotConnector(database(), firestore(), auth());
const hubspotConnectorScheduler = new HubspotScheduler(hubspotConnector, database(), firestore(), storage());

export const hubspot: Dictionary = {
  auth: providerAuth.exports(),
  http: hubspotConnector.exports(),
  scheduler: hubspotConnectorScheduler.exports(),
};
