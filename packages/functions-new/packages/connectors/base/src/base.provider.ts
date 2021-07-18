import {ProviderAccountDocument} from '../../../../../connectors/base/account.document';
import {Auth} from './auth/base.auth';
import {Metadata} from './base.metadata';
import {AccountsService} from '../../../../../services/accounts.service';
import {NotificationsService} from '../../../../../services/notifications/notifications.service';
import * as oauth2 from 'simple-oauth2';


export abstract class Provider<T extends ProviderAccountDocument = ProviderAccountDocument> {
  abstract type: string;
  abstract metadata: Metadata;
  abstract auth: Auth;
  readonly authenticationInterfaceUrl!: string;

  constructor() {
    this.authenticationInterfaceUrl = 'https://hub.powermyanalytics.com/organizations?provider=' + this.type;
  }

  async lostAccountCredentials(account: T) {
    const accountId = this.id(account);
    await AccountsService.update(accountId, {'token.invalid': true});
    await NotificationsService.notifyAccountTokenExpired(AccountsService.accountRef(accountId), this, account.name, account.organizations || []);
  }

  abstract account(tokenObj: oauth2.Token, organizationRef?: FirebaseFirestore.DocumentReference): Promise<Omit<T, 'token' | 'type' | 'organizations'>>;

  id(account: T): string {
    return this.type + '-' + String(account.id);
  }
}

