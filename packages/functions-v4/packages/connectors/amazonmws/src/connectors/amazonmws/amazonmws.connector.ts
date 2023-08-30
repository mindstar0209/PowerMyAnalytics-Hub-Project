import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {AmazonMwsProvider} from '../../provider/amazonmws.provider';
import {AmazonMwsConnectorConfig} from './config/amazonmws.config';
import {AmazonMWSConnectorSchema} from './schema/amazonmws.schema';
import {AmazonMWSAccount} from '../../amazonmws.account';
import {AmazonMwsOrdersReport} from './reports/orders.report';
import {AmazonMwsFeesReport} from './reports/fees.report';
import {AmazonMWSReturnsReport} from './reports/returns.report';
import {AmazonMwsReimbReport} from './reports/reimb.report';
import {AmazonMwsEstimatedFeeFBAReport} from './reports/estimated_fee_FBA.report';
import {AmazonMWSReturnsFBAReport} from './reports/returns_FBA.report';
import {AmazonMwsFeedbackReport} from './reports/feedback.report';
import {AmazonMwsInventoryEventsFBAReport} from './reports/inventory_events_FBA.report';
import {AmazonMwsInventoryReport} from './reports/inventory.report';
import {AmazonMwsEstimatedFeeReport} from './reports/estimated_fee.report';
import {AmazonMwsInventoryFBAReport} from './reports/inventory_FBA.report';
import {AmazonMwsExcessInventoryFBAReport} from './reports/excess_inventory_FBA.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {amazonMWSReturnReason} from './constants';

export class AmazonMWSConnector extends Connector<AmazonMWSAccount> {
  type = 'amazonmws';

  provider = new AmazonMwsProvider();
  metadata = new Metadata(this.type, 'Amazon Seller Central', this.provider.metadata.color, {
    websiteType: this.provider.metadata.logo,
  });

  config = new AmazonMwsConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = AmazonMWSConnectorSchema;
  secrets = ['AMAZONMWS_CLIENT_SECRET'];

  reports = [
    new AmazonMwsOrdersReport(),
    new AmazonMwsFeesReport(),
    new AmazonMWSReturnsReport(),
    new AmazonMwsReimbReport(),
    new AmazonMwsEstimatedFeeFBAReport(),
    new AmazonMWSReturnsFBAReport(),
    new AmazonMwsFeedbackReport(),
    new AmazonMwsInventoryEventsFBAReport(),
    new AmazonMwsInventoryReport(),
    new AmazonMwsEstimatedFeeReport(),
    new AmazonMwsInventoryFBAReport(),
    new AmazonMwsExcessInventoryFBAReport(),
  ];

  dataStudioConfig = {
    sourceNames: ['AMAZON'],
    appsScriptId: '1wa87ViTLkCgrJ-GPkvRCAYdCYqb-sB5NP9C5AulzyGhMgMJ-DKhEzoFA',
    deploymentId: 'AKfycbxR5HcCy7_IVCg3_lK2CczPRIeg0OFLcUBorchFdfd8ut-sTHRPjYUX',
    templateId: '0036e6c6-fbc5-4bad-8719-400ee59bce5c',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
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
