import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorCredentialsOAuthProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {ConfigItem} from '../../../../shared/types/connector';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {amazonmwsAuthenticationConfig, AmazonMWSAuthenticationConfig, amazonMWSMarketplaces} from './amazonmws.config';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {AuthorizationError, BadRequestError, TryAgainSoonError} from '../../utils/errors/errors';
import * as MwsApi from 'amazon-mws';

export interface AmazonMWSAccount extends ProviderAccountDocument {
  marketplaces?: string[];
  isFBA?: string;
}

export class AmazonMWSOAuthProvider extends ConnectorCredentialsOAuthProvider<AmazonMWSAccount, AmazonMWSAuthenticationConfig> {
  title = 'Amazon MWS';
  color = {base: '#ff9900', contrast: 'black'};

  logoName = 'amazon/amazon';

  credentialsFields: ConfigItem[] = [
    {
      type: 'INFO_LIST',
      name: 'amazonmwsInstructions',
      displayName: 'Obtain your API Keys',
      options: [
        {
          label: 'How to find my API keys',
          value: 'https://www.powermyanalytics.com/files/Amazon.com.Sales.Cost.Data.Import.-.Obtaining.API.Keys.Version.3.1.pdf'
        },
        {label: 'Use your API keys as an input.', value: ''}
      ]
    },
    {
      type: 'TEXTINPUT',
      name: 'sellerId',
      displayName: 'Seller ID',
      helpText: 'Your Seller ID'
    }, {
      type: 'TEXTINPUT',
      name: 'mwsAuthToken',
      displayName: 'MWS Auth Token',
      helpText: 'Your MWS Auth Token'
    },
    {
      type: 'SELECT_SINGLE',
      name: 'marketplace',
      displayName: 'Marketplaces',
      helpText: 'Select your default marketplace',
      options: Object.keys(amazonMWSMarketplaces).map((a: string) => ({label: amazonMWSMarketplaces[a].name, value: a}))
    },
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give account a nickname'
    },
    {
      type: 'CHECKBOX', // Can't use checkbox https://github.com/angular/components/issues/7891
      name: 'isFBA',
      displayName: 'Using FBA',
      helpText: 'Is using Fulfillment By Amazon services',
      default: true
    },
    // #1663 violation of Acceptable Use Policies
    // {
    //   type: 'INFO_LIST',
    //   name: 'amazonmwsDeveloperKeysInstructions',
    //   displayName: 'Optional:',
    // },
    // {
    //   type: 'INFO_LIST',
    //   name: 'amazonmwsDeveloperKeysInstructions1',
    //   displayName: 'Use your own developer AWS access keys',
    // },
    // {
    //   type: 'TEXTINPUT',
    //   name: 'awsAccessKeyId',
    //   displayName: 'AWS Access Key Id',
    //   helpText: 'Your AWS Access Key Id',
    //   optional: true
    // }, {
    //   type: 'TEXTINPUT',
    //   name: 'secretKey',
    //   displayName: 'Secret Key',
    //   helpText: 'Your Secret Key',
    //   optional: true
    // },
  ];

  constructor() {
    super('amazonmws', amazonmwsAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'client_credentials'): Promise<oauth2.AccessToken> {
    console.info('code', code);

    let usingOwnKeys = false;
    let keys;
    if (code.awsAccessKeyId !== '' && code.secretKey !== '') {
      keys = {
        id: code.awsAccessKeyId,
        secret: code.secretKey
      };
      usingOwnKeys = true;
    }

    const token = {
      seller_id: code.sellerId,
      mws_auth_token: code.mwsAuthToken,
      marketplace: code.marketplace, // default marketplace - require for knowing the url of the dummy request
      name: code.name,
      isFBA: code.isFBA,
      keys: usingOwnKeys ? keys : null // important for asking "if(token.keys)" to be false
    };

    try {
      await this.userMarketplaces(token); // dummy for checking keys
    } catch (e) {
      throw new BadRequestError(e.message);
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async userMarketplaces(token: oauth2.Token) {
    const marketplacesReq: DataResponse = await this.requestSync(token, 'sellers', 'search', {
      Version: '2011-07-01',
      Action: 'ListMarketplaceParticipations'
    });
    const marketplacesRes = marketplacesReq.data;

    return subsetFields(marketplacesRes.map((m: any) => m.MarketplaceId), Object.keys(amazonMWSMarketplaces));
  }

  // support regular pagination for non-report entities
  async requestSync(token: oauth2.Token, type: string, method: string, otherParams: any = {}): Promise<DataResponse> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    const started = Date.now();

    let data: any[] = [];
    while (pagination) {
      if (pagination.page) {
        switch (type) {
          case 'sellers':
            otherParams.Action = 'ListMarketplaceParticipationsByNextToken';
            break;
          case 'finances':
            otherParams.Action = 'ListFinancialEventsByNextToken';
            break;
        }
        otherParams.NextToken = pagination.page;
      }

      let req: DataResponse;
      try {
        if ((Date.now() - started) / 1000 / 60 > 6) { // run sync 6 minutes and then create new run
          console.log('in before timeout');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }

        req = await this.request(token, type, method, otherParams);

      } catch (e) {
        if (e instanceof TryAgainSoonError) {
          console.log('in tryAgainSoon');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }
        throw e;
      }

      data = data.concat(req.data);

      pagination = req.extras.length > 0 ? req.extras[0] as PaginationComplexResponse : null;
    }

    return new DataResponse(data);
  }

  async request(token: oauth2.Token, type: string, method: string, otherParams: any = {}): Promise<DataResponse> {
    const keys: any = {};
    if (token.keys) { // use client own keys
      keys.id = token.keys.id;
      keys.secret = token.keys.secret;
    } else { // use pma keys by region
      keys.id = this.config.pmaKeys[amazonMWSMarketplaces[token.marketplace].region].id;
      keys.secret = this.config.pmaKeys[amazonMWSMarketplaces[token.marketplace].region].secret;
    }

    const host = amazonMWSMarketplaces[token.marketplace].apiUrl;

    const amazonMws: any = new MwsApi();
    amazonMws.setApiKey(keys.id, keys.secret);
    amazonMws.setHost(host); // set apiURL by marketplace

    console.info('requesting Amazon MWS', host, token, type, method, otherParams, keys);

    let json, data;
    try {
      json = await amazonMws[type][method]({
        SellerId: token.seller_id,
        MWSAuthToken: token.mws_auth_token,
        ...otherParams
      });
    } catch (e) {
      if (e.Message.indexOf('exceeding limit of 17 per 5 minutes') > -1 || // creating report request limit
        (type === 'reports' && method === 'submit' && (e.Code === 'RequestThrottled' || e.Message === 'Request is throttled' || e.Message.indexOf('You exceeded your quota') > -1)) || // creating report failed because of throttling
        (type === 'finances' && method === 'search' && (e.Code === 'RequestThrottled' || e.Message === 'Request is throttled' || e.Message.indexOf('You exceeded your quota') > -1)) ||
        e.Message.indexOf('An error occurred with our connection to AmazonMws') > -1) {
        throw new TryAgainSoonError(e.Message);
      }
      console.error(e);
      if (e.OriginalError && e.OriginalError.Code === 'AccessDenied') {
        throw new AuthorizationError(e.Message);
      }
      throw new Error(e.Message);
    }

    const extras = [];
    let nextToken;
    switch (type) {
      case 'finances': // fees request (only shipment events)
        nextToken = json.NextToken;
        data = json.FinancialEvents.ShipmentEventList.ShipmentEvent;
        json = Array.isArray(data) ? data : [data]; // if one item it is an object, not array

        if (nextToken) { // fees pagination
          extras.push(new PaginationComplexResponse(nextToken));
        }
        break;
      case 'sellers':
        nextToken = json.NextToken;
        data = json.ListMarketplaces.Marketplace;
        json = Array.isArray(data) ? data : [data]; // if one item it is an object, not array

        if (nextToken) { // fees pagination
          extras.push(new PaginationComplexResponse(nextToken));
        }
        break;
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token) {
    return {
      id: token.seller_id,
      name: token.name,
      email: null,
      photoURL: null,
      isFBA: token.isFBA === undefined ? true : token.isFBA // Checking undefined for v2 users
    };
  }
}
