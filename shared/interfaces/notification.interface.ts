import * as firebase from 'firebase/app';
import { PublicOrganizationData } from './organization.interface';
import { PublicUserData, UserPermission } from './user.interface';

export enum NotificationType {
  Invitation = 'invitation',
  Removal = 'removal'
}

export enum NotificationAction {
  Accept = 'accept',
  Decline = 'decline',
  View = 'view'
}

export interface InvitationNotification extends Notification {
  type: NotificationType.Invitation;
  userData?: PublicUserData;
  permission: UserPermission,
  organizationData?: PublicOrganizationData;
}

export interface RemovalNotification extends Notification {
  type: NotificationType.Removal;
  userData?: PublicUserData;
  organizationData?: PublicOrganizationData;
}

export interface Notification {
  type: string;
  to: firebase.firestore.DocumentReference;
  hasDispatched?: boolean;
  status: undefined | NotificationAction;
}

