import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {CampaignMonitorAuth} from './auth/campaignmonitor.auth';

const providerAuth = new CampaignMonitorAuth();

import {CampaignMonitorConnector} from './connectors/campaignmonitor/campaignmonitor.connector'; // TODO move up to imports
const campaignmonitorConnector = new CampaignMonitorConnector(database(), firestore(), auth(), storage());
const campaignmonitorConnectorScheduler = new ConnectorScheduler(
  campaignmonitorConnector,
  database('scheduler'),
  firestore(),
  storage()
);

export const campaignmonitor: Dictionary = {
  auth: providerAuth.exports(),

  http: campaignmonitorConnector.exports(),
  scheduler: campaignmonitorConnectorScheduler.exports(),
};
