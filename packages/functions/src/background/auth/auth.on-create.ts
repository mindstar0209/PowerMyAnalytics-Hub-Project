import * as functions from 'firebase-functions';
import {UserRecord} from 'firebase-functions/lib/providers/auth';
import {admin} from '../../firebase';
import {UsersService} from '../../services/users.service';
import fetch from 'node-fetch';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {events} from '../../services/events/events';
import {InvitationsService} from '../../services/invitations.service';
import {organizationsService} from '../../services';
import {ProvidersList} from '../../connectors';
import {DocumentReference} from '@firebase/firestore-types';
export class OnCreateAuth {
  static migrateableAccountsProviders = new Set([
    'facebook',
    'cartstack',
    'amazonmws',
    'paypal',
    'shareasale',
    'criteo',
  ]);

  constructor(private user: UserRecord) {}

  /**
   * Initialize event
   */
  async init() {
    console.log('Working on user', this.user);
    console.log('uid', this.user.uid);

    // Reinforce uniqueness of event
    if (!events.isUnique(this.user.uid)) {
      return;
    }

    const oldUser = await this.getOldUser();
    console.log('oldUser', oldUser);

    const organizations: FirebaseFirestore.DocumentReference[] = await this.getUserOrganizations(this.user, oldUser);
    console.log('organizations', organizations);

    await this.registerUserWithOrganizations(organizations, Boolean(oldUser), oldUser ? oldUser.token : null);

    // Migrate old accounts
    if (oldUser && oldUser.accounts) {
      await Promise.all(
        Object.entries(oldUser.accounts).map(async ([k, accounts]: [string, any]) => {
          if (OnCreateAuth.migrateableAccountsProviders.has(k)) {
            const provider = ProvidersList.find(p => p.type === k);
            if (provider) {
              try {
                await Promise.all(
                  Object.values(accounts).map((account: any) =>
                    Promise.all(organizations.map(org => provider.createAccount(org.id, account.token)))
                  )
                );
              } catch (e) {
                console.error("Couldn't migrate account to new organization");
                console.error(e);
              }
            } else {
              console.warn("Couldn't migrate unknown provider", k);
            }
          }
        })
      );
    }
  }

  async getUserOrganizations(
    user: admin.auth.UserRecord,
    oldUser?: any
  ): Promise<FirebaseFirestore.DocumentReference[]> {
    // Check if user has invitations
    const userInvitations = await InvitationsService.listForEmail(user.email);
    console.log('invitations', userInvitations);
    if (userInvitations.length > 0) {
      // Add the new user as a member
      await Promise.all(
        userInvitations.map(invite => {
          const organization = organizationsService.organizationRef(invite.organizationId);
          return organizationsService.addMember(organization, user.uid, invite.role);
        })
      );

      return userInvitations.map(invite => organizationsService.organizationRef(invite.organizationId));
    }

    // If no invites, create a new organization
    const org = await organizationsService.createForUser(this.user, oldUser);
    return [org];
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
  private registerUserWithOrganizations(organizations: DocumentReference[], isMigrated: boolean, apiToken?: string) {
    const additionalProps: Dictionary = {
      organizations: organizations,
      isMigrated,
    };
    if (apiToken) {
      additionalProps.apiToken = apiToken;
    }
    console.log('additionalProps', additionalProps);
    return UsersService.create(this.user, additionalProps);
  }
}

export const onCreateAuth = functions.auth.user().onCreate((user: UserRecord) => new OnCreateAuth(user).init());
