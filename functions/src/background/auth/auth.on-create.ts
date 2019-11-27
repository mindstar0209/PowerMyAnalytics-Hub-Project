import * as functions from 'firebase-functions';
import {UserRecord} from 'firebase-functions/lib/providers/auth';
import {admin} from '../../../firebase';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UsersService} from '../../services/users.service';

export class OnCreateAuth {

  constructor(private user: UserRecord) {
  }

  /**
   * Initialize event
   */
  async init() {
    // TODO make sure this event is unique
    return this.registerUserWithOrganization(
      await OrganizationsService.createForUser(this.user)
    );
  }

  /**
   * Create a new document for the user and add its initial organization
   * @param organization
   */
  private registerUserWithOrganization(organization: admin.firestore.DocumentReference) {
    return UsersService.create(this.user, {
      organizations: [organization]
    });
  }

}

export const onCreateAuth = functions.auth.user().onCreate((user: UserRecord) => new OnCreateAuth(user).init());
