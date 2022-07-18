import {admin} from '../../firebase';
import {OrganizationsService} from '../organizations/organizations.service';
import {UserRole} from '../../../../shared/types/user';
import {InvitationNotificationDocument, NotificationType} from '../../../../shared/types/notification';
import {UsersService} from '../users.service';

export class NotificationsService {
  private organizationsService!: OrganizationsService;

  init(organizationsService: OrganizationsService) {
    this.organizationsService = organizationsService;
  }

  sendInvitation(
    organization: FirebaseFirestore.DocumentSnapshot,
    user: FirebaseFirestore.DocumentSnapshot,
    role: UserRole
  ) {
    return admin
      .firestore()
      .collection('notifications')
      .add({
        type: NotificationType.Invitation,
        to: [user.ref],
        organization: organization.ref,
        organizationData: this.organizationsService.getPublicData(organization.data()),
        user: user.ref,
        userData: UsersService.getPublicData(user),
        role: role,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
  }

  notifyInvitationAcceptance(notification: FirebaseFirestore.DocumentSnapshot) {
    // TODO think on something smart to do.
  }

  notifyGeneric(
    ref: FirebaseFirestore.DocumentReference,
    message: string,
    subType: string | null = null,
    linkUrl: string | null = null,
    linkTitle: string | null = null
  ) {
    return admin
      .firestore()
      .collection('notifications')
      .add({
        type: NotificationType.Generic,
        to: [ref],
        message,
        subType,
        linkUrl,
        linkTitle,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
  }

  notifyInvitationDismissal(notification: FirebaseFirestore.DocumentSnapshot) {
    const data: InvitationNotificationDocument = notification.data() as InvitationNotificationDocument;
    return admin
      .firestore()
      .collection('notifications')
      .add({
        ...data,
        type: NotificationType.InvitationDismissal,
        to: [data.organization],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
  }

  notifyRemoval(organization: FirebaseFirestore.DocumentSnapshot, user: FirebaseFirestore.DocumentSnapshot) {
    return admin
      .firestore()
      .collection('notifications')
      .add({
        type: NotificationType.Removal,
        to: [user.ref],
        organization: organization.ref,
        organizationData: this.organizationsService.getPublicData(organization.data()),
        user: user.ref,
        userData: UsersService.getPublicData(user),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
  }

  notifyTemplateError(users: string[], title: string, type: string, page: number, errors: number) {
    return Promise.all(
      users.map(uid =>
        admin
          .firestore()
          .collection('notifications')
          .add({
            type: NotificationType.DataStudioTemplateError,
            to: [UsersService.userRef(uid)],
            connector: {title, type},
            page,
            errors,
            createdAt: new Date(),
            updatedAt: new Date(),
          })
      )
    );
  }

  async notifyAccountTokenExpired(
    accountRef: FirebaseFirestore.DocumentReference,
    type: string,
    name: string,
    organizations: FirebaseFirestore.DocumentReference[]
  ) {
    await admin.firestore().collection('notifications').add({
      type: NotificationType.AccountTokenExpired,
      to: organizations,
      provider: type,
      accountId: accountRef.id,
      name: name,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async notifySqlConnectionInvalid(
    host: string,
    database: string,
    organizations: FirebaseFirestore.DocumentReference[]
  ) {
    await admin.firestore().collection('notifications').add({
      type: NotificationType.SqlConnectionInvalid,
      to: organizations,
      host,
      database,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
}
