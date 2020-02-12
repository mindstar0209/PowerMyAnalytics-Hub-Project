import * as functions from 'firebase-functions';
import {UserRecord} from 'firebase-functions/lib/providers/auth';
import {admin} from '../../../firebase';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {UsersService} from '../../services/users.service';
import fetch from 'node-fetch';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {ProvidersList} from '../../connectors';
import {events} from '../../services/events/events';

export class OnCreateAuth {

  static migrateableAccountsProviders = new Set(['cartstack', 'amazonmws', 'paypal', 'shareasale', 'criteo']);

  constructor(private user: UserRecord) {
  }

  /**
   * Initialize event
   */
  async init() {
    // Reinforce uniqueness of event
    if (!events.isUnique(this.user.uid)) {
      return;
    }

    const oldUser = await this.getOldUser();

    const organization: FirebaseFirestore.DocumentReference = await OrganizationsService.createForUser(this.user, oldUser);
    await this.registerUserWithOrganization(organization, Boolean(oldUser), oldUser ? oldUser.token : null);

    // Migrate old accounts
    if (oldUser && oldUser.accounts) {
      await Promise.all(Object.entries(oldUser.accounts).map(async ([k, accounts]: [string, any]) => {
        if (OnCreateAuth.migrateableAccountsProviders.has(k)) {
          const provider = ProvidersList.find(p => p.type === k);
          if (provider) {
            await Promise.all(Object.values(accounts).map((account: any) =>
              provider.createAccount(organization.id, account.token)));
          } else {
            console.warn('Couldn\'t migrate unknown provider', k);
          }
        }
      }));
    }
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
