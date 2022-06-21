import {Organization, OrganizationBilling, OrganizationBillingEvent, OrganizationConnection, OrganizationIntegration, OrganizationSQLDatabase, OrganizationToken} from './organization.interface';
import {BaseDocument} from '../base';
import {AdminDocumentReference} from '../document-reference';
import firebase from 'firebase';


export interface OrganizationDocumentBillingEvent extends OrganizationBillingEvent<firebase.firestore.Timestamp> {
}

export interface OrganizationDocumentBilling extends OrganizationBilling<firebase.firestore.Timestamp> {
}

export interface OrganizationDocumentSQLDatabase extends OrganizationSQLDatabase<firebase.firestore.Timestamp> {
}

export interface OrganizationDocumentConnection extends OrganizationConnection<firebase.firestore.Timestamp> {
  ref: AdminDocumentReference;
}

export interface OrganizationDocumentIntegrationUsage extends OrganizationIntegration<firebase.firestore.Timestamp> {
}

export interface OrganizationDocument extends BaseDocument, Organization<firebase.firestore.Timestamp> {
}

export interface OrganizationTokenDocument extends BaseDocument, OrganizationToken {
}
