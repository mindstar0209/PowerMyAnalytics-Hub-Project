import {AuthDetails, defaultCredentialsFields} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {CampaignMonitorAccount} from '../campaignmonitor.account';
import {CampaignMonitorAPIClient} from '../api/campaignmonitor.api';
import {GrantOrCredentialsAuth} from '../../src/auth/grant-or-credentials.auth';

export class CampaignMonitorAuth extends GrantOrCredentialsAuth<CampaignMonitorAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat('')
  );

  constructor() {
    super('campaignmonitor', {
      clientId: '119459',
      clientSecret: process.env.CAMPAIGNMONITOR_CLIENT_SECRET!,
      tokenHost: 'https://api.createsend.com/',
      tokenPath: 'oauth/token',
      authorizationPath: 'oauth',
      authScope: 'ViewReports,ViewSubscribersInReports,ViewTransactional,ManageLists,AdministerAccount,automation',
      apiUrl: 'https://api.createsend.com/api/v3.2/',
    });
  }

  static getClient(account: Partial<CampaignMonitorAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new CampaignMonitorAPIClient(account as CampaignMonitorAccount);
  }

  async account(token: Token) {
    const client = CampaignMonitorAuth.getClient({token});
    // TODO fix account method if needed
    if (token.apiKey) {
      // Client Credentials
      await this.getClients(token); // dummy request for checking keys
      return {
        id: md5(token.apiKey),
        name: token.name,
        email: null,
        photoURL: null,
      };
    } else {
      // User Grant
      // https://www.campaignmonitor.com/api/account/#getting-primary-contact
      const primaryReq = await this.request('primarycontact.json', token, 'profile');
      const primaryEmail = primaryReq.EmailAddress;
      // https://www.campaignmonitor.com/api/account/#getting-administrators
      const primaryDetails = await this.request('admins.json', token, 'profile', {email: primaryEmail});
      return {
        id: primaryEmail,
        name: primaryDetails.Name,
        email: primaryEmail,
        photoURL: null,
      };
    }
  }
}
