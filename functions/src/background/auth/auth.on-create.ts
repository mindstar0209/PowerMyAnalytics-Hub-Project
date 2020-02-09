import * as functions from 'firebase-functions';
import {UserRecord} from 'firebase-functions/lib/providers/auth';
import {admin} from '../../../firebase';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UsersService} from '../../services/users.service';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export class OnCreateAuth {

  constructor(private user: UserRecord) {
  }

  /**
   * Initialize event
   */
  async init() {
    // TODO make sure this event is unique

    const oldUser = await this.getOldUser();

    const organization = await OrganizationsService.createForUser(this.user, oldUser);
    await this.registerUserWithOrganization(organization, Boolean(oldUser), oldUser ? oldUser.token : null);

    // Migrate old accounts
    // if (oldUser && oldUser.accounts) {
    //   Object.entries(oldUser.accounts).map(([k, accounts]) => {
    //     const provider = ProvidersList.find(p => p.type === k);
    //     if (provider) {
    //       Object.values(accounts).map(account => {
    //
    //       });
    //     } else {
    //       console.warn('Couldn\'t migrate unknown provider', k);
    //     }
    //   });
    // }
  }

  async getOldUser() {
    const email = encodeURIComponent(String(this.user.email));
    const req = await fetch('https://us-central1-pma-auth.cloudfunctions.net/user-adminInfo?email=' + email);
    if (req.status !== 200) {
      return null;
    }

    return req.json();
  }

  /**
   * Create a new document for the user and add its initial organization
   */
  private registerUserWithOrganization(organization: admin.firestore.DocumentReference, isMigrated: boolean, apiToken?: string) {
    const additionalProps: Dictionary = {
      organizations: [organization],
      isMigrated
    };
    if (apiToken) {
      additionalProps.apiToken = apiToken;
    }
    return UsersService.create(this.user, additionalProps);
  }

}

export const onCreateAuth = functions.auth.user().onCreate((user: UserRecord) => new OnCreateAuth(user).init());
