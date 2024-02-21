import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {ShipStationProvider} from '../../provider/shipstation.provider';
import {ShipStationConnectorConfig} from './config/shipstation.config';
import {ShipStationAccount} from '../../shipstation.account';
import {ShipStationOrdersAndLineItemsReport} from './reports/orders_and_line_items.report';
import {ShipStationOrdersReport} from './reports/orders.report';
import {ShipStationOrdersDimensionsReport} from './reports/orders_dimensions.report';
import {ShipStationLineItemsReport} from './reports/line_items.report';
import {ShipStationShipmentsReport} from './reports/shipments.report';
import {Storage} from '@google-cloud/storage';

export class ShipStationConnector extends Connector<ShipStationAccount> {
  type = 'shipstation';

  provider = new ShipStationProvider();
  metadata = new Metadata(this.type, 'ShipStation');

  config = new ShipStationConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [
    new ShipStationOrdersAndLineItemsReport(),
    new ShipStationOrdersReport(),
    new ShipStationOrdersDimensionsReport(),
    new ShipStationLineItemsReport(),
    new ShipStationShipmentsReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1V3G0Da8jdMtsROcbyAWfB2LuQRIOTfVs2bzo3uRUdhF5QjCtZFHwdWQM',
    deploymentId: 'AKfycbz4aq5dPRscW1px2LA6MvyZ7j7qO33cKeiuF6HcPc0TD_ATSOTlofwPBLUZRGGztiM',
    templateId: '0e1d4813-1205-43d4-b988-fd99428bb1e4',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
