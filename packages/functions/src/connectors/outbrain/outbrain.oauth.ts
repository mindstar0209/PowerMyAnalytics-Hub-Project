import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {ConnectorCredentialsOAuthProvider, OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {outbrainAuthenticationConfig, OutbrainAuthenticationConfig} from './outbrain.config';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {decrypt, encrypt} from '../../utils/encryption/encryption';
import {base64encode} from '../../../../shared/utils/base64/base64';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {OutbrainSubAccount} from './outbrain.connector';
import {dayTime} from '../../../../shared/utils/date/date';
import {AuthorizationError, TooManyRequestsError} from '../../utils/errors/errors';

export interface OutbrainAccount extends ProviderAccountDocument {
  marketers?: OutbrainSubAccount[];
}

export class OutbrainOAuthProvider extends ConnectorCredentialsOAuthProvider<
  OutbrainAccount,
  OutbrainAuthenticationConfig
> {
  title = 'Outbrain';
  color = {base: '#ff9900', contrast: 'white'};

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'outbrainInstructions',
      displayName: 'Obtain your API Token',
      options: [
        {label: 'For using Outbrain API register for the beta plan.', value: ''},
        {
          label: 'Registration link',
          value: 'http://developer.outbrain.com/amplify-api/register-for-private-beta-plan/',
        },
        {
          label:
            "Then try to generate token via web interface using email and password (If you can't see Amplify API Token form, this means that your email doesn't have access to the Amplify API).",
          value: '',
        },
        {
          label: 'Generating token link',
          value: 'http://developer.outbrain.com/amplify-api/register-for-private-beta-plan/',
        },
        {label: "Be careful, every user have only 2 attempts to connect every hour (Outbrain's limit).", value: ''},
        {label: 'Use your Outbrain email and password as an input.', value: ''},
      ],
    },
    {
      type: 'TEXTINPUT',
      name: 'email',
      displayName: 'Email',
      helpText: 'Your Email',
    },
    {
      type: 'TEXTINPUT',
      name: 'password',
      displayName: 'Password',
      helpText: 'Your Password',
    },
  ]);

  constructor() {
    super('outbrain', outbrainAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('email', code.email);
    if (code.password) {
      // is first login or refresh token
      console.info('password', code.password);
    } else {
      console.info('encryptedClientSecret', code.encryptedPassword);
      code.password = decrypt(code.encryptedPassword);
    }

    const reqUrl = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(code.email + ':' + code.password);

    const headers = {
      Authorization: 'Basic ' + authorization,
    };

    const res = await fetch(reqUrl, {
      headers,
    });

    const json = await res.json();

    if ('message' in json) {
      throw new Error(json.message);
    }

    const token: any = {
      access_token: json['OB-TOKEN-V1'],
    };

    token.expires_in = (20 * dayTime) / 1000; // token expire after 30 days
    token.expires_at = new Date(Date.now() + 20 * dayTime);
    token.credentials = {
      email: code.email,
      encryptedPassword: code.encryptedPassword ? code.encryptedPassword : encrypt(code.password),
    };

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting Outbrain', reqUrl, token.access_token, type, otherParams);

    const res = await fetch(reqUrl, {
      headers: {
        'OB-TOKEN-V1': token.access_token,
      },
    });

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      if (res.status === 429) {
        // Number of Reports requests for Marketer exceeded rate limit - 10 report requests per minute
        throw new TooManyRequestsError(
          json.message + " Please wait 1 minute and retry. If it didn't help please backfill this date range"
        );
      }
      if ('errorMessage' in json) {
        if (json.errorMessage === 'Unauthorized') {
          throw new AuthorizationError(json.moreInfo);
        }
        throw new Error(json.errorMessage + ' - ' + json.moreInfo);
      }
      throw new Error(JSON.stringify(json));
    }

    // pagination
    const extras = [];
    const nextOffset = otherParams.offset + otherParams.limit;
    switch (type) {
      case 'report':
        if (json.campaignResults.find((e: any) => e.totalResults > nextOffset)) {
          console.info('in pagination');
          extras.push(new PaginationComplexResponse(nextOffset));
        }
        break;
      case 'report_content':
        if (json.totalResults > nextOffset) {
          console.info('in pagination');
          extras.push(new PaginationComplexResponse(nextOffset));
        }
        break;
      case 'campaigns':
        if (json.totalCount > nextOffset) {
          console.info('in pagination');
          extras.push(new PaginationComplexResponse(nextOffset));
        }
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
    const email = token.credentials.email;
    return {
      id: email,
      name: email,
      email: null,
      photoURL: null,
    };
  }
}
