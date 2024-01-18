import {TwoStepAuth} from '@pma-functions/connectors-base/src/auth/two-step.auth';
import {AuthDetails, defaultCredentialsFields} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {AmazonAdsAccount} from '../amazon.account';
import {AmazonAPIClient} from '../api/amazon.api';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import * as express from 'express';
import * as httpErrors from 'http-errors';
import {amazonAdsRegions} from '../connectors/amazon/constants';
import {oAuth2Config} from '@pma-functions/connectors-base/src/auth/base.auth';

export class AmazonAuth extends TwoStepAuth<AmazonAdsAccount> {
  /***
   * Authentication App: No (Each client has an individual app for himself that he configured by self)
   * Admin Users: No
   * Can emulate redirect: No
   */

  authDetails: AuthDetails = new AuthDetails(
    this.type,
    defaultCredentialsFields.concat([
      {
        type: 'INFO_LIST',
        name: 'amazonadsInstructions',
        displayName: 'Establish an API client',
        options: [
          {
            label: 'How to connect to Amazon Ads.',
            value:
              'https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-amazon-ads#Create_a_security_profile',
          },
        ],
      },
      {
        type: 'SELECT_SINGLE',
        name: 'region',
        displayName: 'Region',
        helpText: 'Select your region',
        options: Object.keys(amazonAdsRegions).map((a: string) => ({
          label: amazonAdsRegions[a].name,
          value: a,
        })),
      },
    ])
  );

  constructor() {
    super('amazon', {
      clientId: 'amzn1.application-oa2-client.9b0466e9c442412c8139b154f2e5d7ea',
      clientSecret: process.env.AMAZON_CLIENT_SECRET!,
      tokenHost: 'https://api.amazon.com/auth/o2/',
      tokenPath: 'token',
      authorizationHost: 'https://www.amazon.com/',
      authorizationPath: 'ap/oa',
      authScope: 'profile advertising::campaign_management',
    });
  }

  async authorizeURL(organizationId: string, req: express.Request, res: express.Response): Promise<string> {
    if (!req.query.clientId || !req.query.region) {
      throw new httpErrors.BadRequest('Missing account configuration');
    }

    this.additionalRedirectAuthFields = {
      client_id: req.query.clientId as string, // override with user's app credentials
    };

    const url = await super.authorizeURL(organizationId, req, res);

    // https://advertising.amazon.com/API/docs/en-us/setting-up/step-4-authorization-grant#determine-the-url-prefix-for-your-region
    const region = req.query.region as string;

    return region === 'na' ? url : url.replace('www', amazonAdsRegions[region].authorizationHostReplace);
  }

  // Create a new client for requestToken
  getOauth2Client(code: any, grantType: GRANT_TYPE = 'authorization_code', extra: any = null) {
    const path = grantType === 'refresh_token' ? 'token' : 'query';

    // https://advertising.amazon.com/API/docs/en-us/concepts/authorization/access-tokens#authorization-servers
    let tokenHost = this.config.tokenHost;
    const region = extra[path].region as string;

    tokenHost = region === 'na' ? tokenHost : tokenHost.replace('.com', amazonAdsRegions[region].tokenHostReplace);

    const config: oAuth2Config = Object.assign({}, this.config, {
      clientId: extra[path].clientId,
      clientSecret: extra[path].clientSecret,
      tokenHost,
    });

    return this.createOAuth2Client(config);
  }

  async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'authorization_code',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    console.log('extra', extra);
    console.log('extra.query', extra.query);

    const token = (await super.getAccessToken(code, grantType, extra)).token;

    // store keys in token
    const path = grantType === 'refresh_token' ? 'token' : 'query';
    token.region = extra[path].region;
    token.clientId = extra[path].clientId;
    token.clientSecret = extra[path].clientSecret;

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  static getClient(account: Partial<AmazonAdsAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new AmazonAPIClient(account as AmazonAdsAccount);
  }

  async account(token: Token) {
    const client = AmazonAuth.getClient({token});
    const req = await client.me();
    const res = req.data;

    const region = token.region.toUpperCase(); // account can have multiple regions, split by region for separate accounts, because the access token is different #2901

    return {
      id: `${res.user_id}_${region}`,
      name: `${res.name} (${region})`,
      email: res.email,
      photoURL: null,
    };
  }
}
