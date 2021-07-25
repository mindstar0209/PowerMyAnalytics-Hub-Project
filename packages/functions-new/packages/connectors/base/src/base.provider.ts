import {Auth} from './auth/base.auth';
import * as oauth2 from 'simple-oauth2';
import {Metadata} from './metadata/metadata';
import {ProviderAccountDocument} from './account.document';


export abstract class Provider<T extends ProviderAccountDocument = ProviderAccountDocument> {
  abstract type: string;
  abstract metadata: Metadata;
  abstract auth: Auth;

  get authenticationInterfaceUrl(): string {
    return 'https://hub.powermyanalytics.com/organizations?provider=' + this.type
  }

  abstract account(tokenObj: oauth2.Token, organizationRef?: FirebaseFirestore.DocumentReference): Promise<Omit<T, 'token' | 'type' | 'organizations'>>;

  // id(account: ProviderAccountDocument): string {
  //   return account.type + '-' + String(account.id);
  // }
  //
  // async lostAccountCredentials(account: ProviderAccountDocument) {
  //   const accountId = this.id(account);
  //   await accountsService.update(accountId, {'token.invalid': true});
  //   await notificationsService.notifyAccountTokenExpired(accountsService.accountRef(accountId), this, account.name, account.organizations || []);
  // }
}

