import {Token} from 'simple-oauth2';
import {MailChimpAuthenticationConfig, mailChimpAuthenticationConfig} from './mailchimp.config';
import fetch from 'node-fetch';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {AuthorizationError, CodedError, ForbiddenError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';

const Mailchimp = require('mailchimp-api-v3');

export interface MailChimpAccount extends ProviderAccountDocument {
  metadata: {
    dc: string;
    role: string;
  };
  timezone: string;

  lists?: any[];
  campaigns?: any[];
  automations?: any[];
  customerJourneys?: any[];
}

export class MailChimpOAuthProvider extends ConnectorGrantOAuthProvider<
  MailChimpAccount,
  MailChimpAuthenticationConfig
> {
  title = 'Mailchimp';
  color = {base: '#111111', contrast: 'white'};

  constructor() {
    super('mailchimp', mailChimpAuthenticationConfig);
  }

  static getClient(account: MailChimpAccount) {
    console.info('Mailchimp Client Created');
    return new Mailchimp(account.token.access_token + '-' + account.metadata.dc);
  }

  async request(
    client: any,
    path: string,
    count: number | null = null,
    objectName?: string,
    offset = 0
  ): Promise<DataResponse> {
    let newPath = path;
    if (count) {
      newPath += newPath.includes('?') ? '&' : '?';
      newPath += 'count=' + count;
      if (offset) {
        newPath += '&offset=' + offset;
      }
    }

    console.info('Mailchimp Request', newPath);

    try {
      const data = await client.get({path: newPath});
      const extras = [];

      if (objectName && count && data[objectName].length === count) {
        extras.push(new PaginationComplexResponse(offset + count));
      }
      return new DataResponse(objectName ? data[objectName] : data, extras);
    } catch (e) {
      console.error(e);
      // User Disabled, Permissions
      if (e.status === 401) {
        // TODO commented at 2020-09-06 , check tasker behavior || (e.status === 403 && e.title === 'User Disabled')) {
        throw new AuthorizationError(`${e.title} - ${e.detail}`);
      }
      if (e.status === 403) {
        throw new ForbiddenError(`${e.title} - ${e.detail}`);
      }
      throw e;
    }
  }

  async account(token: Token) {
    const res = await fetch(this.config.tokenHost + this.config.metadataPath, {
      headers: {Authorization: 'OAuth ' + token.access_token},
    });
    const metadata = await res.json();

    if (metadata.error) {
      if (metadata.error === 'invalid_token') {
        throw new AuthorizationError(metadata.error_description);
      } else {
        throw new CodedError(res.status, metadata.error + ' - ' + metadata.error_description);
      }
    }

    const account: Partial<MailChimpAccount> = {
      id: metadata.user_id,
      name: metadata.accountname,
      email: metadata.login && metadata.login.email ? metadata.login.email : null,
      photoURL: metadata.login && metadata.login.avatar ? metadata.login.avatar : null,
      metadata,
    };

    // ask for timezone
    const client = MailChimpOAuthProvider.getClient({...(account as MailChimpAccount), token});
    const root = await this.request(client, '/');
    account.timezone = root.data.account_timezone;

    return account as MailChimpAccount;
  }
}
