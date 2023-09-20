import * as oauth2 from 'simple-oauth2';
import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {defaultCredentialsFields, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {amazonadsAuthenticationConfig, AmazonAdsAuthenticationConfig, amazonAdsRegions} from './amazon.config';
import {BadRequestError, TryAgainSoonError} from '../../utils/errors/errors';
import {ConnectorTwoStepOAuthProvider} from '../base/base.oauth.two-step';
import * as express from 'express';
import {ConfigItem} from '../../../../shared/types/connector';
import {oAuth2Config} from '../base/base.oauth';
import {AmazonAdsSubAccount} from './amazon.connector';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import fetch from 'node-fetch';

export interface AmazonAdsAccount extends ProviderAccountDocument {
  profiles?: AmazonAdsSubAccount[];
}

export class AmazonAdsOAuthProvider extends ConnectorTwoStepOAuthProvider<
  AmazonAdsAccount,
  AmazonAdsAuthenticationConfig
> {
  title = 'Amazon Ads';
  color = {base: '#ff9900', contrast: 'black'};

  logoName = 'amazon/amazon';

  credentialsInfo: ConfigItem[] = [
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
  ];

  providerDetails = new OAuthDetailsProvider(this, this.credentialsInfo.concat(defaultCredentialsFields));

  constructor() {
    super('amazon', amazonadsAuthenticationConfig);
  }

  async getAuthorizeURL(req: express.Request, res: express.Response): Promise<string> {
    if (!req.query.clientId || !req.query.region) {
      throw new BadRequestError('Missing account configuration');
    }

    this.additionalRedirectAuthFields = {
      client_id: req.query.clientId as string, // override with user's app credentials
    };

    const url = await super.getAuthorizeURL(req, res);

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

  async request(
    path: string,
    method = 'GET',
    headers: any = {},
    body: any = null,
    other_params: any = {}
  ): Promise<DataResponse> {
    const url = Object.keys(other_params).length === 0 ? path : (path += '?' + new URLSearchParams(other_params));

    console.info('requesting Amazon Ads', url, headers, other_params, body);

    const actualBody = body ? {body: JSON.stringify(body)} : {};

    const res = await fetch(url, {headers, ...actualBody, method});

    if (res.status === 429) {
      // #2828 may support exponential backoff https://advertising.amazon.com/API/docs/en-us/concepts/rate-limiting
      throw new TryAgainSoonError();
    }

    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      throw new Error('invalid json response: ' + text + ':' + path);
    }

    if (!res.ok) {
      console.error('json', json);
      throw new Error(json.code ? json.code + ': ' + (json.details ?? json.detail) : json.message);
    }

    // pagination
    const extras = [];
    if (other_params.count && json.length === other_params.count) {
      extras.push(new PaginationComplexResponse(other_params.startIndex + other_params.count));
    }
    if (json.nextToken) {
      extras.push(new PaginationComplexResponse(json.nextToken));
    }

    return new DataResponse(json, extras);
  }

  async account(token: Token) {
    const req = await this.request(this.config.apiUrl.account, 'GET', {
      Authorization: 'Bearer ' + token.access_token,
    });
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
