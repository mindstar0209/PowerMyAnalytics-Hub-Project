import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {AmazonMwsProvider} from '../../provider/amazonmws.provider';
import {AmazonMwsConnectorConfig} from './config/amazonmws.config';
import {AmazonMwsConnectorSchema} from './schema/amazonmws.schema';
import {AmazonMWSAccount} from '../../amazonmws.account';
import {AmazonMwsOrdersReport} from './reports/orders.report';
import {AmazonMwsFeesReport} from './reports/fees.report';
import {AmazonMwsReturnsReport} from './reports/returns.report';
import {AmazonMwsReimbReport} from './reports/reimb.report';
import {AmazonMwsEstimatedFeeFBAReport} from './reports/estimated_fee_FBA.report';
import {AmazonMwsReturnsFBAReport} from './reports/returns_FBA.report';
import {AmazonMwsFeedbackReport} from './reports/feedback.report';
import {AmazonMwsInventoryEventsFBAReport} from './reports/inventory_events_FBA.report';
import {AmazonMwsInventoryReport} from './reports/inventory.report';
import {AmazonMwsEstimatedFeeReport} from './reports/estimated_fee.report';
import {AmazonMwsInventoryFBAReport} from './reports/inventory_FBA.report';
import {AmazonMwsExcessInventoryFBAReport} from './reports/excess_inventory_FBA.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

const amazonMWSReturnReason: Dictionary<string> = {
  UNKNOWN_OTHER_REASON: 'Other reason',
  'CR-ORDERED_WRONG_ITEM': 'Accidental order',
  'CR-FOUND_BETTER_PRICE': 'Better price available',
  'CR-NO_REASON_GIVEN': 'No reason given',
  'CR-QUALITY_UNACCEPTABLE': '"Performance or quality not adequate',
  'CR-NOT_COMPATIBLE': 'Incompatible or not useful for intended purpose',
  'CR-DAMAGED_BY_FC': 'Damaged due to inappropriate packaging',
  ACTIVATION_FAILURE: 'Activation failure',
  POOR_SERVICE_COVERAGE: 'Poor service coverage',
  SERVICE_PACKAGE_NOT_AS_NEEDED: 'Service package not as needed',
  NUMBER_PORTING_ISSUES: 'Number porting issues',
  'CR-MISSED_ESTIMATED_DELIVERY': 'Missed estimated delivery date',
  'CR-MISSING_ITEM_IN_SET': 'Missing item in the set',
  'CR-MISSING_PARTS': 'Missing parts or accessories',
  'CR-DAMAGED_BY_CARRIER': 'Damaged during shipping',
  'CR-SWITCHEROO': 'Different from what was ordered',
  'CR-DEFECTIVE': 'Defective/Does not work properly',
  'CR-EXTRA_ITEM': 'Arrived in addition to what was ordered',
  'CR-UNWANTED_ITEM': 'No longer needed/wanted',
  'CR-WARRANTY': 'Defect emerged after use',
  'CR-RECALL': 'Recall',
  NOT_COMPATIBLE_WITH_PHONE: 'Not compatible with my phone',
  NOT_COMPATIBLE_WITH_SERVICE: 'Not compatible with my service',
  REBATE_ELIGIBILITY: 'Rebate eligibility issue',
  CARRIER_BILL_NOT_AS_EXPECTED: 'Carrier bill not as expected',
  CARRIER_SWITCHING_COST: 'Current carrier switching cost (termination fee)',
  'CR-UNAUTHORIZED_PURCHASE': 'Unauthorized purchase',
  'SR-CANCEL': 'SUBSCRIPTION-RETURN-CANCEL',
  'SR-SINGLE_ISSUE': 'SUBSCRIPTION-RETURN-SINGLE_ISSUE',
  'SR-OTHER': 'SUBSCRIPTION-RETURN-OTHER',
  PRODUCT_NOT_ITALIAN: 'Product or Manual is not in Italian',
  PRODUCT_NOT_SPANISH: 'Product or Manual is not in Spanish',
  'RECYCLE-LEGAL-COMP': 'RECYCLE-LEGAL-COMPLIANCE',
  'AR-NO_REASON_GIVEN': 'ASSOCIATE-RETURN-NO_REASON_GIVEN',
  'AR-EXECUTION_ERROR': 'ASSOCIATE-RETURN-EXECUTION_ERROR',
  'AR-CUSTOMER_ERROR': 'ASSOCIATE-RETURN-CUSTOMER_ERROR',
  'UND-INSUFFICIENT_ADDRESS': 'Insufficient or incorrect address',
  'UND-FAILED_DELIVERY_ATTEMPTS': 'Failed Delivery Attempts',
  'UND-REFUSED': 'Refused',
  'UND-UNKNOWN': 'Unknown Reason',
  'UND-UNCLAIMED': 'Unclaimed',
  'UND-MISSORT': 'Missort',
  'UND-MISSING-LABEL': 'Missing Label',
  'AMZ-PG-APP-TOO-SMALL': 'Too small',
  'AMZ-PG-APP-TOO-LARGE': 'Too large',
  'AMZ-PG-APP-STYLE': 'Style not as expected',
  'AMZ-PG-MISORDERED': 'Ordered wrong style/size/color',
  'AMZ-PG-BAD-DESC': 'Different from website description',
  DID_NOT_LIKE_FABRIC: "Didn't like fabric",
  DID_NOT_LIKE_COLOR: 'Did not like color',
  'AMZ-PG-WJ-TOO-SMALL': 'Wrong size: too small/short',
  'AMZ-PG-WJ-TOO-LARGE': 'Wrong size: too large/long',
  'AMZ-PG-WJ-BATTERY': 'Dead battery/does not work',
  'AMZ-PG-WJ-NO-DOCS': 'Missing paperwork/manual/warrantee',
  'AMZ-PG-WJ-BAD-CLASP': 'Broken or malfunctioning clasp',
  'AMZ-PG-WJ-LOOSE-STONE': 'Missing or loose stone',
  'AMZ-PG-WJ-NO-CERT': 'Missing promised certification',
  'AMZ-PG-WJ-TARNISHED': 'Tarnished/unacceptable condition',
  'CR-GIFT_RETURN': 'Gift Return',
  'CR-UNKNOWN_OTHER_REASON_M1K': 'Other reason',
  FLOWER_QUALITY: 'Flower Quality',
  LEFT_ON_PREMISES: 'Left on Premises',
  WINE: 'Wine Return',
  'PRE-ADVISED': 'Pre Advised',
  WRONG_SIZE: 'Wrong Size',
  POOR_FIT: "Item doesn't fit",
  WRONG_COLOUR: 'Item is the wrong color',
  BROKEN: 'Broken',
  ELECTRICAL_FAULT: 'Electrical Fault',
  FLOWER_DAMAGE: 'Flower Damage',
  POOR_PRESENTATION: 'Poor Presentation',
  NOT_AS_PHOTO: 'Item not as shown by photo on website',
  ORDERED_TWO: 'Ordered two',
  NOT_AS_EXPECTED: 'Not as expected',
  NOT_AS_ORDERED: 'Not as ordered',
  DUPLICATE_ORDER: 'Customer ordered duplicate items',
  WRONG_ITEM_ORDERED: 'Wrong Item Ordered',
  NEVER_ARRIVED: 'Item never arrived',
  NEVER_DISPATCHED: 'Never Dispatched',
  SHOE_HALF_SIZE_LARGE: 'Shoe is a half size too large',
  SHOE_HALF_SIZE_SMALL: 'Shoe is a half size too small',
  SHOE_FULL_SIZE_LARGE: 'Shoe is a full size too large',
  SHOE_FULL_SIZE_SMALL: 'Shoe is a full size too small',
  SHOE_TOO_WIDE: 'Shoe is too wide',
  SHOE_TOO_NARROW: 'Shoe is too narrow',
  TOO_SMALL_EXCHANGE: 'Too small/short (exchange)',
  TOO_LARGE_EXCHANGE: 'Too large/long (exchange)',
  DO_NOT_LIKE_STYLE: 'Do not like style (exchange)',
  BOOT_SHAFT_POOR_FIT: 'Boot shaft poor fit',
  SHOE_ARCH_POOR_FIT: 'Shoe arch does not fit',
  WRONG_MATERIAL: 'Item is of the wrong material',
  NOT_COMFORTABLE: 'Shoe is uncomfortable',
  PART_NOT_COMPATIBLE: 'Part not compatible with existing system',
  EXCESSIVE_INSTALLATION: 'Excessive Installation/Did not Install',
  RENTAL_RETURN: 'Done with my rental',
  'TA-CR-DEFECTIVE': 'Defective/Does not work properly',
  'TA-CR-NOT_AS_PICTURED': 'Different from website description',
  'TA-CR-QUALITY': 'Performance or quality not adequate',
  'TA-CR-FABRIC': 'Fabric not as expected',
  'TA-CR-NO_LONGER_WANTED': 'No longer needed/wanted',
  'TA-CR-TOO_LARGE': 'Too large',
  'TA-CR-TOO_SMALL': 'Too small',
  'TA-CR-TOO_LONG': 'Too long',
  'TA-CR-TOO_SHORT': 'Too short',
  'TA-CR-ARRIVED_TOO_LATE': 'Arrived too late',
  'TA-CR-OTHER': 'Other reason',
  'TA-CR-WRONG_ITEM_SENT': 'Different from what was ordered',
  'TA-CR-FOUND_BETTER_PRICES': 'Better price available',
  'TA-CR-NOT_COMPATIBLE': 'Product is not fully compatible with my existing system.',
  'TA-CR-MISSING_PARTS': 'Product is missing parts/accessories.',
  'TA-CR-DAMAGED_ON_ARRIVAL': 'Damaged upon arrival',
  'TA-CR-ADDITIONAL_ITEM': 'Arrived in addition to what was ordered',
  'TA-UND-REFUSED': 'Customer refused delivery',
  'TA-UND-NO_ANSWER': 'Return to sender - no answer',
  'TA-UND-BAD_ADDRESS': 'Return to sender - bad address',
  'TA-UND-BY_CUSTOMER': 'Return to sender - by customer',
};

export class AmazonMWSConnector extends Connector<AmazonMWSAccount> {
  type = 'amazonmws';

  provider = new AmazonMwsProvider();
  metadata = new Metadata(this.type, 'Amazon Seller Central', this.provider.metadata.color, {
    websiteType: 'amazon/amazon',
  });

  config = new AmazonMwsConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = AmazonMwsConnectorSchema;
  secrets = ['AMAZONMWS_CLIENT_SECRET'];

  reports = [
    new AmazonMwsOrdersReport(),
    new AmazonMwsFeesReport(),
    new AmazonMwsReturnsReport(),
    new AmazonMwsReimbReport(),
    new AmazonMwsEstimatedFeeFBAReport(),
    new AmazonMwsReturnsFBAReport(),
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
