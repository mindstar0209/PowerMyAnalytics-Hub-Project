import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {AmazonMWSProvider} from '../../provider/amazonmws.provider';
import {AmazonMWSConnectorConfig} from './config/amazonmws.config';
import {AmazonMWSConnectorSchema} from './schema/amazonmws.schema';
import {AmazonMWSAccount} from '../../amazonmws.account';
import {AmazonMWSOrdersReport} from './reports/orders.report';
import {AmazonMWSFeesReport} from './reports/fees.report';
import {AmazonMWSReturnsReport} from './reports/returns.report';
import {AmazonMWSReimbReport} from './reports/reimb.report';
import {AmazonMWSEstimatedFeeFBAReport} from './reports/estimated_fee_FBA.report';
import {AmazonMWSReturnsFBAReport} from './reports/returns_FBA.report';
import {AmazonMWSFeedbackReport} from './reports/feedback.report';
import {AmazonMWSInventoryEventsFBAReport} from './reports/inventory_events_FBA.report';
import {AmazonMWSInventoryReport} from './reports/inventory.report';
import {AmazonMWSEstimatedFeeReport} from './reports/estimated_fee.report';
import {AmazonMWSInventoryFBAReport} from './reports/inventory_FBA.report';
import {AmazonMWSExcessInventoryFBAReport} from './reports/excess_inventory_FBA.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {amazonMWSReturnReason} from './constants';
import {AmazonMWSSalesAndTraffic} from './reports/sales_and_traffic.report';
import {AmazonMWSSalesAndTrafficByAsin} from './reports/sales_and_traffic_by_asin.report';
import {Storage} from '@google-cloud/storage';

export class AmazonMWSConnector extends Connector<AmazonMWSAccount> {
  type = 'amazonmws';

  provider = new AmazonMWSProvider();
  metadata = new Metadata(this.type, 'Amazon Seller Central', this.provider.metadata.color, {
    websiteType: this.provider.metadata.logo,
  });

  config = new AmazonMWSConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = AmazonMWSConnectorSchema;
  secrets = ['AMAZONMWS_CLIENT_SECRET', 'AWS_SECRET_ACCESS_KEY'];

  reports = [
    new AmazonMWSOrdersReport(),
    new AmazonMWSFeesReport(),
    new AmazonMWSReturnsReport(),
    new AmazonMWSReimbReport(),
    new AmazonMWSEstimatedFeeFBAReport(),
    new AmazonMWSReturnsFBAReport(),
    new AmazonMWSFeedbackReport(),
    new AmazonMWSInventoryEventsFBAReport(),
    new AmazonMWSInventoryReport(),
    new AmazonMWSEstimatedFeeReport(),
    new AmazonMWSInventoryFBAReport(),
    new AmazonMWSExcessInventoryFBAReport(),
    new AmazonMWSSalesAndTraffic(),
    new AmazonMWSSalesAndTrafficByAsin().setStorage(this.storage),
  ];

  dataStudioConfig = {
    sourceNames: ['AMAZON'],
    appsScriptId: '1wa87ViTLkCgrJ-GPkvRCAYdCYqb-sB5NP9C5AulzyGhMgMJ-DKhEzoFA',
    deploymentId: 'AKfycbxR5HcCy7_IVCg3_lK2CczPRIeg0OFLcUBorchFdfd8ut-sTHRPjYUX',
    templateId: 'f08bf4dc-1e80-4b99-b822-8f1ab952fdd6',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }

  async formatReportData(data: Dictionary[], account: AmazonMWSAccount) {
    if (data.length === 0) {
      return [];
    }

    // determine if in returns report and should resolve return reason code
    if ('Return_reason' in data[0]) {
      // if field in requested fields
      for (const datum of data) {
        datum.reason_ = amazonMWSReturnReason[datum.Return_reason] || datum.Return_reason; // Return_reason forced by dependencies for reason_
      }
    }

    return data;
  }
}
