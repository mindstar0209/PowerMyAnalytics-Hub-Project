import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubSpotAuth} from './auth/hubspot.auth';
import {HubspotConnector} from './connectors/hubspot/hubspot.connector';
import {HubspotAPIClient} from './api/hubspot.api';
import {HubspotConnectorScheduler} from './connectors/hubspot/scheduler/hubspot.connector.scheduler';

HubspotAPIClient.rtdb = database();

const providerAuth = new HubSpotAuth();
const hubspotConnector = new HubspotConnector(database(), firestore(), auth(), storage());
const hubspotConnectorScheduler = new HubspotConnectorScheduler(hubspotConnector, database('scheduler'), firestore(), storage());

export const hubspot: Dictionary = {
  auth: providerAuth.exports(),
  http: hubspotConnector.exports(),

  scheduler: hubspotConnectorScheduler.exports(),
};
