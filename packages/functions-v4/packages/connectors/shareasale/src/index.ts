import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {ShareASaleConnector} from './connectors/shareasale/shareasale.connector';

export const shareasale = new ShareASaleConnector(database(), firestore(), auth()).exports();
