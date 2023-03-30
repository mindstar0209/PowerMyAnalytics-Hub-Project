import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {OutbrainConnector} from './connectors/outbrain/outbrain.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {OutbrainAuth} from './auth/outbrain.auth';

const providerAuth = new OutbrainAuth();

const outbrainConnector = new OutbrainConnector(database(), firestore(), auth());
const outbrainConnectorScheduler = new ConnectorScheduler(outbrainConnector, database(), firestore(), storage());

export const outbrain = {
  auth: providerAuth.exports(),

  outbrain: {
    http: outbrainConnector.exports(),
    scheduler: outbrainConnectorScheduler.exports(),
  },
};
