import * as functions from 'firebase-functions';
import { DocumentSnapshot } from 'firebase-functions/lib/providers/firestore';
import { OrganizationsService } from '../../services/organizations.service';
import { OnWriteDocument } from '../on-write.documennt';

class OnWriteOrganization extends OnWriteDocument {

  protected entity = 'Organization';
  protected onUpdateFieldsTriggers = ['users'];

  init(snapshot: functions.Change<DocumentSnapshot>, context: functions.EventContext) {
    return super.init(snapshot, context);
  }

  /**
   * On create document
   */
  async onCreate() {
    return Promise.all([
      OrganizationsService.patchUsersData(this.snapshot.after)
    ]);
  }

  /**
   * On update document
   */
  onUpdate() {
    return Promise.all([
      this.handleUsersChange()
    ]);
  }

  /**
   * On delete document
   */
  async onDelete() {
    return;
  }

  /**
   * Whenever the users property is changed, refresh `usersData`.
   */
  private handleUsersChange() {
    if (!this.hasUsersChanges())
      return;

    return OrganizationsService.patchUsersData(this.snapshot.after);
  }

  /**
   * Check if the users of the organizations has changed.
   */
  private hasUsersChanges(): boolean {
    return Object.keys(this.snapshot.before.get('users')) !== Object.keys(this.snapshot.after.get('users'));
  }

}

export const onWriteOrganization = functions.firestore
  .document('organizations/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteOrganization().init(snap, context));
