import * as firebase from 'firebase/app';
import {
  Organization,
  OrganizationBilling,
  OrganizationBillingEvent,
  OrganizationConnection
} from '../interfaces/organization.interface';
import {BaseDocument} from './base.document';


export interface OrganizationDocumentBillingEvent extends OrganizationBillingEvent<firebase.firestore.Timestamp> {
}

export interface OrganizationDocumentBilling extends OrganizationBilling<firebase.firestore.Timestamp> {
}

export interface OrganizationDocumentConnection extends OrganizationConnection<firebase.firestore.Timestamp> {
}

export interface OrganizationDocument extends BaseDocument, Organization<firebase.firestore.Timestamp> {
}
