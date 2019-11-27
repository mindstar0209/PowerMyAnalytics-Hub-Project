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
      this.onUpdateUsers()
    ]);
  }

  /**
   * Whenever the users property is changed, refresh `usersData`.
   */
  async onUpdateUsers() {
    return OrganizationsService.patchUsersData(this.snapshot.after);
  }
}

export const onWriteOrganization = functions.firestore
  .document('organizations/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteOrganization().init(snap, context));
