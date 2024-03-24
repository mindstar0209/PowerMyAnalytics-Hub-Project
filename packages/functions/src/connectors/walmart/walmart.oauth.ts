import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import fetch from 'node-fetch';
import {
  ConnectorCredentialsOAuthProvider,
  defaultCredentialsFields,
  OAuthDetailsProvider,
} from '../base/base.oauth.credentials';
import {walmartAuthenticationConfig, WalmartAuthenticationConfig, walmartScopes} from './walmart.config';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import {base64encode} from '../../../../shared/utils/base64/base64';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import {ConfigItem} from '../../../../shared/types/connector';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {v4 as uuid} from 'uuid';
import {AuthorizationError, BadRequestError} from '../../utils/errors/errors';
import {Token} from 'simple-oauth2';

export interface WalmartAccount extends ProviderAccountDocument {
  timezone?: string;
  shipNode?: string;
}

export class WalmartOAuthProvider extends ConnectorCredentialsOAuthProvider<
  WalmartAccount,
  WalmartAuthenticationConfig
> {
  title = 'Walmart (US)';
  color = {base: '#DAA520', contrast: 'white'};

  credentialsInfo: ConfigItem[] = [
    {
      type: 'INFO_LIST',
      name: 'walmartInstructions',
      displayName: 'Create API Key for Power My Analytics as your Solution Provider',
      options: [
        {
          label:
            'Add Power My Analytics as a Solution Provider in your Walmart Developer Portal to create a Client ID and Client Secret.',
          value: 'https://support.powermyanalytics.com/portal/en/kb/articles/how-to-connect-to-walmart',
        },
        {
          label: 'Power My Analytics requires view_only access for Reports, Orders, Returns, and Shipping.',
          value: '',
        },
      ],
    },
  ];
  // credentialsInfo: ConfigItem[] = [
  //   {
  //     type: 'INFO_LIST',
  //     name: 'walmartInstructions',
  //     displayName: 'Obtain your Client ID and Client Secret for Power My Analytics as your Solution Provider',
  //     options: [
  //       {label: 'Create your API Key', value: 'https://developer.walmart.com/doc/us/mp/us-mp-authorize/'},
  //       {
  //         label: 'Make sure that you specify read permissions (view_only) for the relevant scopes - orders, returns, shipping and reports.',
  //         value: ''
  //       },
  //       {label: 'Use the Client ID and Client Secret as an input.', value: ''},
  //     ]
  //   }
  // ];

  providerDetails = new OAuthDetailsProvider(
    this,
    this.credentialsInfo.concat(defaultCredentialsFields).concat([
      {
        type: 'TEXTINPUT',
        name: 'name',
        displayName: 'Name',
        helpText: 'Give account a nickname',
      },
    ])
  );

  constructor() {
    super('walmart', walmartAuthenticationConfig);
  }

  async validateRequiredScopes(token: oauth2.Token) {
    // check if the client defined proper permissions
    const scopesReq = await fetch(this.config.apiUrl + '/v3/token/detail', {
      headers: {
        authorization: 'Basic ' + token.credentials.credentialsBase64,
        'WM_SVC.NAME': 'Walmart Marketplace',
        'WM_SEC.ACCESS_TOKEN': token.access_token,
        'WM_QOS.CORRELATION_ID': uuid(),
        'WM_CONSUMER.CHANNEL.TYPE': this.config.channelType,
      },
    });
    const scopes = (await scopesReq.json()).scopes;

    const missingScopes: string[] = [];
    walmartScopes.forEach(s => {
      if (scopes[s] === 'no_access') {
        missingScopes.push(s);
      }
    });

    if (missingScopes.length > 0) {
      throw new BadRequestError(
        `Please edit the ChannelAdvisor Key Permissions for the API Key. Scopes that missing the view_only permission: ${missingScopes.join(
          ','
        )}`
      );
    }

    token.scopes = walmartScopes; // store user scopes
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('clientId', code.clientId);
    console.info('clientSecret', code.clientSecret);

    const url = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(code.clientId + ':' + code.clientSecret);
    const headers = {
      Authorization: 'Basic ' + authorization,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      'WM_SVC.NAME': 'Walmart Marketplace',
      'WM_QOS.CORRELATION_ID': uuid(),
      'WM_SVC.VERSION': '1.0.0',
      'WM_CONSUMER.CHANNEL.TYPE': this.config.channelType,
    };

    console.info('get token', url, headers);

    const res = await fetch(url, {
      headers,
      body: 'grant_type=client_credentials',
      method: 'POST',
    });

    const token = await res.json();

    if ('error' in token) {
      console.error(token);
      if (Array.isArray(token.error)) {
        throw new Error(token.error[0].code + ' - ' + token.error[0].description);
      } else {
        throw new Error(token.error + ' - ' + token.error_description);
      }
    }

    // add token parameters
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = code;
    token.credentials.credentialsBase64 = authorization;

    if (!token.credentials.name) {
      throw new Error('No name in the token credentials');
    }

    // check required scopes
    await this.validateRequiredScopes(token);

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async asyncRequest(path: string, token: Token): Promise<any> {
    const url = this.config.apiUrl + path;

    console.info('Requesting Walmart Async', url, token.access_token);

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        authorization: 'Basic ' + token.credentials.credentialsBase64,
        'WM_SVC.NAME': 'Walmart Marketplace',
        'WM_SEC.ACCESS_TOKEN': token.access_token,
        'WM_QOS.CORRELATION_ID': uuid(),
        'WM_CONSUMER.CHANNEL.TYPE': this.config.channelType,
        'content-type': 'application/json',
        accept: 'application/json',
        host: 'marketplace.walmartapis.com',
      },
    });

    const json = await res.json();
    console.info('Async response', json);

    if (!res.ok) {
      console.error(json);
      throw new Error(json.message);
    }

    return json;
  }

  async request(
    path: string,
    token: oauth2.Token,
    type: string,
    method?: string,
    otherParams: any = {},
    useStringParams = false
  ): Promise<DataResponse> {
    const url = useStringParams
      ? this.config.apiUrl + path
      : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting Walmart', url, token.access_token, type, method, otherParams);

    const headers = {
      authorization: 'Basic ' + token.credentials.credentialsBase64,
      'WM_SVC.NAME': 'Walmart Marketplace',
      'WM_SEC.ACCESS_TOKEN': token.access_token,
      'WM_QOS.CORRELATION_ID': uuid(),
      'WM_CONSUMER.CHANNEL.TYPE': this.config.channelType,
      'content-type': 'application/json',
      accept: 'application/json',
      host: 'marketplace.walmartapis.com',
    };

    if (type === 'report') {
      let fileContent: string = (await new RemoteUnZipper(url, 'zip', headers).load()) as string;
      fileContent = fileContent.replace(/\r\n/g, '\n').trim();

      return new DataResponse(CSV2JSON(fileContent));
    } else {
      const res = await fetch(url, {
        headers,
        method,
      });

      const json = JSON.parse((await res.text()).trim());

      if ('errors' in json) {
        console.error(json.errors);
        if (json.errors.error[0].code === 'CONTENT_NOT_FOUND.GMP_ORDER_API') {
          return new DataResponse([]);
        }
        throw new Error(json.errors.error[0].description);
      }
      if ('error' in json) {
        console.error(json.error);
        throw new Error(json.error[0].description);
      }

      const extras = [];
      // pagination by type
      switch (type) {
        case 'orders':
          if (json.list.meta.nextCursor) {
            extras.push(new PaginationComplexResponse(json.list.meta.nextCursor));
          }
          break;
        case 'returns':
        case 'inventory':
          if (json.meta.nextCursor) {
            extras.push(new PaginationComplexResponse(json.meta.nextCursor));
          }
          break;
      }

      return new DataResponse(json, extras);
    }
  }

  async account(token: oauth2.Token) {
    const account: any = {
      id: token.credentials.clientId,
      name: token.credentials.name,
      email: null,
      photoURL: null,
    };

    try {
      // figure out account timezone https://developer.walmart.com/api/us/mp/settings#operation/getAllFulfillmentCenters
      const shipNodesReq = await this.request('/v3/settings/shipping/shipnodes', token, 'shipNodes', 'GET');
      const shipNodes = shipNodesReq.data;
      const timezone = shipNodes.find(
        (shipNode: any) => shipNode.nodeType === 'VIRTUAL' && shipNode.status === 'ACTIVE'
      ).timeZone;
      if (timezone) {
        account.timezone = timezone;
      }
      account.shipNode = shipNodes.length > 0 ? shipNodes[0].shipNode : null;
    } catch (e) {
      throw new AuthorizationError('API Key is missing the view_only permission for the shipping scope');
    }

    return account;
  }
}
