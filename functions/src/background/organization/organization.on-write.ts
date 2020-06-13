import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {OnWriteDocument} from '../on-write.documennt';
import {AccountsService} from '../../services/accounts.service';
import {LogsService} from '../../services/logs/logs.service';
import {UsersService} from '../../services/users.service';
import {subscriptionService} from '../../services/subscriptions/zoho.service';
import {OrganizationDocumentBilling} from '../../../../shared/types/organization';
import {isEqual} from 'lodash';



class OnWriteOrganization extends OnWriteDocument {
  protected entity = 'Organization';

  protected updateFieldsTriggers = [
    {description: 'On Update Users', fields: ['users'], handler: this.onUpdateUsers.bind(this)},
    {description: 'On Added Users', fields: ['users'], handler: this.handleAddedUsers.bind(this)},
    {description: 'On Removed Users', fields: ['users'], handler: this.handleRemovedUsers.bind(this)},
    {description: 'On Removed Connection', fields: ['connections'], handler: this.handleRemovedConnections.bind(this)},
    {description: 'On Billing Changed', fields: ['billing'], handler: this.handleBillingChange.bind(this)},
    {description: 'On Details Changed', fields: ['details'], handler: this.handleDetailsChange.bind(this)},
  ];

  async onCreate(): Promise<any> {
    return Promise.all([
      super.onCreate(),
      OrganizationsService.patchUsersData(this.snapshot.after),
    ]);
  }

  /**
   * 1. Whenever the users property is changed, refresh `usersData`.
   * 2. If some users has been removed, notify them
   */
  async onUpdateUsers() {
    return OrganizationsService.patchUsersData(this.snapshot.after);
  }

  /**
   * TODO docs
   */
  async handleAddedUsers() {
    const beforeUsersIds = Object.keys(this.snapshot.before.get('users'));
    const afterUsersIds = Object.keys(this.snapshot.after.get('users'));
    const addedUsersIds = afterUsersIds.filter(userId => !beforeUsersIds.includes(userId));

    if (addedUsersIds.length) {
      return Promise.all(addedUsersIds.map(uid => Promise.all([
        UsersService.addOrganizationAccess(uid, this.snapshot.after.ref),
        LogsService.log(UsersService.userRef(uid), 'user.addedOrganizationAccess')
      ])));
    }

    return;
  }

  /**
   * TODO docs
   */
  async handleRemovedUsers() {
    const beforeUsersIds = Object.keys(this.snapshot.before.get('users'));
    const afterUsersIds = Object.keys(this.snapshot.after.get('users'));
    const removedUsersIds = beforeUsersIds.filter(userId => !afterUsersIds.includes(userId));

    if (removedUsersIds.length) {
      const usersUpdate = removedUsersIds.map(uid => UsersService.removeOrganizationAccess(uid, this.snapshot.after.ref));

      return Promise.all([
        OrganizationsService.notifyRemovedUsers(this.snapshot.after, removedUsersIds),
        Promise.all(usersUpdate),
        LogsService.log(this.snapshot.after.ref, 'organization.memberRemoved')
      ]);
    }

    return;
  }

  /**
   * TODO docs
   */
  async handleRemovedConnections() {
    const beforeConnectionIds = Object.keys(this.snapshot.before.get('connections'));
    const afterConnectionIds = Object.keys(this.snapshot.after.get('connections'));
    const removedConnectionsIds = beforeConnectionIds.filter(connectionId => !afterConnectionIds.includes(connectionId));

    if (removedConnectionsIds.length) {
      return Promise.all(removedConnectionsIds.map(id => AccountsService.removeOrganization(id, this.context.params.id)))
    }

    return;
  }

  /**
   * TODO docs
   */
  async handleDetailsChange() {
    return subscriptionService.updateOrganizationDetails(this.snapshot.after);
  }

  /**
   * TODO docs
   */
  async handleBillingChange() {
    const beforeBilling: OrganizationDocumentBilling = this.snapshot.before.get('billing');
    const afterBilling: OrganizationDocumentBilling = this.snapshot.after.get('billing');

    if (beforeBilling.planCode === afterBilling.planCode && isEqual(beforeBilling.addons, afterBilling.addons)) {
      return;
    }

    const {addons, limits} = await OrganizationsService.getAddonsLimits(afterBilling);

    await OrganizationsService.update(this.snapshot.after.id, {['billing.limits']: limits});
    return subscriptionService.updateForOrganization(this.snapshot.after, addons);
  }
}

export const onWriteOrganization = functions.firestore
  .document('organizations/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteOrganization().init(snap, context));
