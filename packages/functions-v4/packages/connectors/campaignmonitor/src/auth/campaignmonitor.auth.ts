import {AuthDetails} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {CampaignMonitorAccount} from '../campaignmonitor.account';
import {CampaignMonitorAPIClient} from '../api/campaignmonitor.api';
import {GrantOrCredentialsAuth} from '@pma-functions/connectors-base/src/auth/grant-or-credentials.auth';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {ConfigItem} from '@pma/shared/types/connector';
const md5 = require('js-md5');

const campaignMonitorCredentialFields: ConfigItem[] = [
  {
    type: 'INFO_LIST',
    name: 'campaignMonitorInstructions',
    displayName: 'Obtain your API Key',
    options: [],
  },
  {
    type: 'TEXTINPUT',
    name: 'apiKey',
    displayName: 'API Key',
    helpText: 'Your API Key',
  },
  {
    type: 'TEXTINPUT',
    name: 'name',
    displayName: 'Name',
    helpText: 'Give account a nickname',
  },
];

export class CampaignMonitorAuth extends GrantOrCredentialsAuth<CampaignMonitorAccount> {
  /***
   * Authentication App: https://powermyanalytics.createsend.com/admin/applications#/OAuthApp/f447449adfbf52e982e4fd54a7f31690
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: No, app can only set up 1 redirect
   */

  authDetails: AuthDetails = new AuthDetails(this.type, campaignMonitorCredentialFields);

  constructor() {
    super('campaignmonitor', {
      clientId: '119459',
      clientSecret: process.env.CAMPAIGNMONITOR_CLIENT_SECRET!,
      tokenHost: 'https://api.createsend.com/',
      tokenPath: 'oauth/token',
      authorizationPath: 'oauth',
      authScope: 'ViewReports,ViewSubscribersInReports,ViewTransactional,ManageLists,AdministerAccount,automation',
    });
  }

  protected async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'authorization_code',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    if (grantType === 'client_credentials') {
      return this.simpleOAuth2Client.accessToken.create({
        apiKey: code.apiKey,
        name: code.name,
      });
    } else {
      return super.getAccessToken(code, grantType, extra);
    }
  }

  static getClient(account: Partial<CampaignMonitorAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new CampaignMonitorAPIClient(account as CampaignMonitorAccount);
  }

  async account(token: Token) {
    const client = CampaignMonitorAuth.getClient({token});

    if (token.apiKey) {
      // Client Credentials
      await client.getClients(); // dummy request for checking keys
      return {
        id: md5(token.apiKey),
        name: token.name,
        email: null,
        photoURL: null,
      };
    } else {
      // User Grant
      const primaryReq = await client.getPrimaryContact();
      const primaryEmail = primaryReq.EmailAddress;
      const primaryDetails = await client.getPrimaryDetails(primaryEmail);
      return {
        id: primaryEmail,
        name: primaryDetails.Name,
        email: primaryEmail,
        photoURL: null,
      };
    }
  }
}
