import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {OnWriteDocument} from '../on-write.documennt';

class OnWriteOrganization extends OnWriteDocument {
  protected entity = 'Organization';

  protected updateFieldsTriggers = [
    {fields: ['users'], handler: this.onUpdateUsers.bind(this)}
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
    return Promise.all([
      OrganizationsService.patchUsersData(this.snapshot.after),
      this.handleRemovedUsers(),
    ]);
  }

  /**
   * TODO docs
   */
  async handleRemovedUsers() {
    const beforeUsersIds = Object.keys(this.snapshot.before.get('users'));
    const afterUsersIds = Object.keys(this.snapshot.after.get('users'));
    const removedUsersIds = afterUsersIds.filter(userId => !beforeUsersIds.includes(userId));

    return removedUsersIds.length
      ? OrganizationsService.notifyRemovedUsers(this.snapshot.after, removedUsersIds)
      : null;
  }
}

export const onWriteOrganization = functions.firestore
  .document('organizations/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteOrganization().init(snap, context));
