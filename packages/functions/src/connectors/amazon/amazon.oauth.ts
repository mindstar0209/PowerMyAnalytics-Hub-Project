import * as oauth2 from 'simple-oauth2';
import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {defaultCredentialsFields, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {amazonadsAuthenticationConfig, AmazonAdsAuthenticationConfig, amazonAdsRegions} from './amazon.config';
import {AuthorizationError, BadRequestError, TooManyRequestsError} from '../../utils/errors/errors';
import {ConnectorTwoStepOAuthProvider} from '../base/base.oauth.two-step';
import * as express from 'express';
import {ConfigItem} from '../../../../shared/types/connector';
import {oAuth2Config} from '../base/base.oauth';
import {AmazonAdsSubAccount} from "./amazon.connector";
import {DataResponse, PaginationComplexResponse} from "../base/data-response/data-response";
import fetch from "node-fetch";

export interface AmazonAdsAccount extends ProviderAccountDocument {
    profiles?: AmazonAdsSubAccount[];
}

export class AmazonAdsOAuthProvider extends ConnectorTwoStepOAuthProvider<AmazonAdsAccount, AmazonAdsAuthenticationConfig> {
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
            label: 'Create a Login with Amazon application.',
            value: 'https://advertising.amazon.com/API/docs/en-us/setting-up/step-1-create-lwa-app'
          }, {
            label: 'Apply for permission to access the API',
            value: 'https://advertising.amazon.com/API/docs/en-us/setting-up/step-2-complete-application'
          }, {
            label: 'Assign API access to your LwA application',
            value: 'https://advertising.amazon.com/API/docs/en-us/setting-up/step-3-assign-api-access'
          }, {
            label: 'Set Allow a return URL to be https://us-central1-power-my-analytics.cloudfunctions.net/connectors-amazon-token',
            value: 'https://advertising.amazon.com/API/docs/en-us/setting-up/step-4-authorization-grant#allow-a-return-url'
          }
        ]
      },
      {
        type: 'SELECT_SINGLE',
        name: 'region',
        displayName: 'Region',
        helpText: 'Select your region',
        options: Object.keys(amazonAdsRegions).map((a: string) => ({
          label: amazonAdsRegions[a].name,
          value: a
        }))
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
        tokenHost
      });

      return this.createOAuth2Client(config);
    }

    async getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code', extra: any = null): Promise<oauth2.AccessToken> {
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

    async request(path: string, method = 'GET', headers: any = {}, body: any = null, other_params: any = {}): Promise<DataResponse> {
        const url = path + '?' + new URLSearchParams(other_params);

        console.info('requesting Amazon Ads', url, headers, other_params);

        const actualBody = body ? {body: JSON.stringify(body)} : {};

        const res = await fetch(url, {headers, ...actualBody, method});
        const json = await res.json();

        if (!res.ok) {
            if ('errors' in json) {
                const error = json.errors[0];
                throw new Error(error.code + ': ' + error.message);
            } else {
                if (json.code === 3 || json.code === 2) {
                    throw new AuthorizationError();
                }
                if (json.message === 'You have exceeded your rate limit. Try again later.') {
                    throw new TooManyRequestsError(json.message);
                }
                console.error('json', json);
                console.error('res headers', res.headers);
                throw new Error(json.code + ': ' + json.message);
            }
        }

        // if need pagination
        const extras = []; // TODO
        if (json.bookmark) {
            extras.push(new PaginationComplexResponse({bookmark: json.bookmark}));
        }

        return new DataResponse(json, extras);
    }

    // async request(path: string, access_token: string, type: string, method = 'GET') {
    //     const char = path.indexOf('?') > -1 ? '&' : '?';
    //     let url, res;
    //
    //     switch (type) {
    //         case 'profile':
    //             url = path + char;
    //             res = await fetch(url, {
    //                 headers: {
    //                     'authorization': 'Bearer ' + access_token
    //                 }
    //             });
    //             break;
    //         case 'profiles':
    //             url = this.apiURL + path + char;
    //             res = await fetch(url, {
    //                 headers: {
    //                     'authorization': 'Bearer ' + access_token,
    //                     'amazon-advertising-api-clientid': this.conf.client_id
    //                 },
    //                 method
    //             });
    //             break;
    //         case 'entities':
    //             url = this.apiURL + path + char;
    //             res = await fetch(url, {
    //                 headers: {
    //                     'authorization': 'Bearer ' + access_token,
    //                     'amazon-advertising-api-clientid': this.conf.client_id,
    //                     'amazon-advertising-api-scope': profileId
    //                 },
    //                 method
    //             });
    //             break;
    //         default:
    //             throw new Error('Must supply type');
    //     }
    //
    //     return await res.json();
    // }

    async account(token: Token) {
      const req = await this.request(this.config.apiUrl.account, 'GET',{
          'Authorization': 'Bearer ' + token.access_token
      });
      const res = req.data;

      return {
        id: res.user_id,
        name: res.name,
        email: res.email,
        photoURL: null
      };
    }
}
