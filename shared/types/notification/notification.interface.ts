import * as firebase from 'firebase/app';
import { PublicOrganizationData } from '../organization/organization.interface';
import { PublicUserData, UserRole } from '../user/user.interface';

export enum NotificationType {
  Invitation = 'invitation',
  InvitationAcceptance = 'invitationAcceptance',
  InvitationDismissal = 'invitationDismissal',
  Removal = 'removal',
}

export enum NotificationAction {
  Accept = 'accept',
  Decline = 'decline',
  View = 'view'
}

export interface InvitationNotification extends Notification {
  type: NotificationType.Invitation;
  userData?: PublicUserData;
  permission: UserRole;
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

