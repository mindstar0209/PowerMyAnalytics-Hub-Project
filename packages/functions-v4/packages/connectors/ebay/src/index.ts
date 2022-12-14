import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {EbayConnector} from './connectors/ebay/ebay.connector';

export const ebay = new EbayConnector(database(), firestore(), auth()).exports();
