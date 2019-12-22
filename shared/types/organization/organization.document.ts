import * as firebase from 'firebase/app';
import {
  Organization,
  OrganizationBilling,
  OrganizationBillingEvent,
  OrganizationConnection
} from './organization.interface';
import {admin} from '../../../functions/firebase';
import {BaseDocument} from '../base';


export interface OrganizationDocumentBillingEvent extends OrganizationBillingEvent<firebase.firestore.Timestamp> {
}

export interface OrganizationDocumentBilling extends OrganizationBilling<firebase.firestore.Timestamp> {
}

export interface OrganizationDocumentConnection extends OrganizationConnection<firebase.firestore.Timestamp> {
  ref: admin.firestore.DocumentReference;
}

export interface OrganizationDocument extends BaseDocument, Organization<firebase.firestore.Timestamp> {
}
