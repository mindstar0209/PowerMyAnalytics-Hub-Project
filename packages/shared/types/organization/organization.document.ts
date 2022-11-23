import {
  Organization,
  OrganizationBilling,
  OrganizationBillingEvent,
  OrganizationConnection,
  OrganizationIntegration,
  OrganizationSQLDatabase,
  OrganizationToken,
} from './organization.interface';
import {BaseDocument} from '../base';
import {AdminDocumentReference} from '../document-reference';
import {Timestamp} from 'firebase/firestore';

export interface OrganizationDocumentBillingEvent extends OrganizationBillingEvent<Timestamp> {}

export interface OrganizationDocumentBilling extends OrganizationBilling<Timestamp> {}

export interface OrganizationDocumentSQLDatabase extends OrganizationSQLDatabase<Timestamp> {}

export interface OrganizationDocumentConnection extends OrganizationConnection<Timestamp> {
  ref: AdminDocumentReference;
}

export interface OrganizationDocumentIntegrationUsage extends OrganizationIntegration<Timestamp> {}

export interface OrganizationDocument extends BaseDocument, Organization<Timestamp> {}

export interface OrganizationTokenDocument extends BaseDocument, OrganizationToken {}
