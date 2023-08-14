import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {HubspotAuth} from './auth/hubspot.auth';

const providerAuth = new HubspotAuth();

import {HubspotConnector} from './connectors/hubspot/hubspot.connector'; // TODO move up to imports
const hubspotConnector = new HubspotConnector(database(), firestore(), auth());
const hubspotConnectorScheduler = new ConnectorScheduler(hubspotConnector, database(), firestore(), storage());

export const hubspot: Dictionary = {
  auth: providerAuth.exports(),

  http: hubspotConnector.exports(),
  scheduler: hubspotConnectorScheduler.exports(),
};
