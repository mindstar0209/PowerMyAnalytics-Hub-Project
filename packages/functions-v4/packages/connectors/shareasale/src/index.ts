import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {ShareASaleConnector} from './connectors/shareasale/shareasale.connector';
import {ShareASaleAuth} from './auth/shareasale.auth';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new ShareASaleAuth();

const shareasaleConnector = new ShareASaleConnector(database(), firestore(), auth());
const shareasaleConnectorScheduler = new ConnectorScheduler(shareasaleConnector, database(), firestore(), storage());

export const shareasale = {
  auth: providerAuth.exports(),

  shareasale: {
    http: shareasaleConnector.exports(),
    scheduler: shareasaleConnectorScheduler.exports(),
  },
};
