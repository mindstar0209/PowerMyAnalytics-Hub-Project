import {mailChimpAuthenticationConfig} from './mailchimp.config';
import fetch from 'node-fetch';
import {AuthorizationError, CodedError, ForbiddenError} from '../../utils/errors/errors';
import {DataResponse, PaginationComplexResponse} from '../../connectors/base/data-response/data-response';

const Mailchimp = require('mailchimp-api-v3');

export class MailchimpAPIClient {
  client?: any;

  constructor(private accessToken: string) {
  }

  setDC(dc: string) {
    this.client = new Mailchimp(this.accessToken + '-' + dc);
    return this;
  }

  private async request(path: string, count: number | null = null, objectName?: string, offset = 0): Promise<DataResponse> {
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
      const data = await this.client.get({path: newPath});
      const extras = [];

      if (objectName && count && data[objectName].length === count) {
        extras.push(new PaginationComplexResponse(offset + count));
      }
      return new DataResponse(objectName ? data[objectName] : data, extras);
    } catch (e) {
      console.error(e);
      // User Disabled, Permissions
      if (e.status === 401) { // TODO commented at 2020-09-06 , check tasker behavior || (e.status === 403 && e.title === 'User Disabled')) {
        throw new AuthorizationError(`${e.title} - ${e.detail}`);
      }
      if (e.status === 403) {
        throw new ForbiddenError(`${e.title} - ${e.detail}`);
      }
      throw e;
    }
  }

  async metadata() {
    const {tokenHost, metadataPath} = mailChimpAuthenticationConfig;
    const res = await fetch(tokenHost + metadataPath, {headers: {'Authorization': 'OAuth ' + this.accessToken}});
    const metadata = await res.json();

    if (metadata.error) {
      if (metadata.error === 'invalid_token') {
        throw new AuthorizationError(metadata.error_description);
      } else {
        throw new CodedError(res.status, metadata.error + ' - ' + metadata.error_description);
      }
    }

    this.setDC(metadata.dc);

    return metadata;
  }

  async me() {
    const root = await this.request('/');
    return root.data
  }
}

//
// export class MailChimpOAuthProvider extends ConnectorGrantOAuthProvider<MailChimpAccount, MailChimpAuthenticationConfig> {
//   title = 'Mailchimp';
//   color = {base: '#111111', contrast: 'white'};
//
//   constructor() {
//     super('mailchimp', mailChimpAuthenticationConfig);
//   }
//
//   async account(token: Token) {
//     const client = new MailchimpAPIClient(token.access_token);
//
//     const metadata = await client.getMetadata();
//     const account: Partial<MailChimpAccount> = {
//       id: metadata.user_id,
//       name: metadata.accountname,
//       email: metadata.login && metadata.login.email ? metadata.login.email : null,
//       photoURL: metadata.login && metadata.login.avatar ? metadata.login.avatar : null,
//       metadata
//     };
//
//     // ask for timezone
//     const me = await client.me();
//     account.timezone = me.account_timezone;
//
//     return account as MailChimpAccount;
//   }
// }
