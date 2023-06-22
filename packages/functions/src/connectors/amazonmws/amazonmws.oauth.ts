import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {OAuthDetailsProvider} from '../base/base.oauth.credentials';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {amazonmwsAuthenticationConfig, AmazonMWSAuthenticationConfig, amazonMWSMarketplaces} from './amazonmws.config';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {AuthorizationError, BadRequestError, ServerError, TryAgainSoonError} from '../../utils/errors/errors';
import {ConnectorTwoStepOAuthProvider} from '../base/base.oauth.two-step';
import * as express from 'express';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import * as SellingPartnerAPI from 'amazon-sp-api';
import {accountsService} from '../../services';

export interface AmazonMWSAccount extends ProviderAccountDocument {
  marketplaces?: string[]; // all client marketplaces
  marketplace: string; // default marketplace
  isFBA?: string;
}

export class AmazonMWSOAuthProvider extends ConnectorTwoStepOAuthProvider<
  AmazonMWSAccount,
  AmazonMWSAuthenticationConfig
> {
  title = 'Amazon Seller Central';
  color = {base: '#ff9900', contrast: 'black'};

  logoName = 'amazon/amazon';

  additionalRedirectAuthFields = {
    application_id: this.config.application_id,
  };

  providerDetails = new OAuthDetailsProvider(this, [
    {
      type: 'INFO_LIST',
      name: 'amazonspInstructions',
      displayName: 'Configure Your Account',
      options: [
        {
          label: 'Select 1 "Marketplace" from the Region you want to report.',
          value: '',
        },
        {
          label:
            'FYI: All Marketplaces in the Region will be available with this 1 data source. The purpose of selecting the "Marketplace" is to set language and date formatting.',
          value: '',
        },
        {
          label: 'See this article for more information. ',
          value:
            'https://support.powermyanalytics.com/portal/en/kb/articles/connecting-to-amazon-mws#Connect_to_Amazon_in_your_Hub',
        },
      ],
    },
    {
      type: 'SELECT_SINGLE',
      name: 'marketplace',
      displayName: 'Marketplace',
      helpText: 'Select your default marketplace',
      options: Object.keys(amazonMWSMarketplaces).map((a: string) => ({
        label: `${amazonMWSMarketplaces[a].region.toUpperCase()} - ${amazonMWSMarketplaces[a].name}`,
        value: a,
      })),
    },
    {
      type: 'TEXTINPUT',
      name: 'name',
      displayName: 'Name',
      helpText: 'Give account a nickname',
    },
    {
      type: 'CHECKBOX', // Can't use checkbox https://github.com/angular/components/issues/7891
      name: 'isFBA',
      displayName: 'Using FBA',
      helpText: 'Is using Fulfillment By Amazon services',
      default: true,
    },
  ]);

  constructor() {
    super('amazonmws', amazonmwsAuthenticationConfig);
  }

  // https://developer-docs.amazon.com/sp-api/docs/authorizing-selling-partner-api-applications#constructing-an-oauth-authorization-uri
  async getAuthorizeURL(req: express.Request, res: express.Response): Promise<string> {
    const url = await super.getAuthorizeURL(req, res);

    if (!req.query.marketplace || !req.query.name || !('isFBA' in req.query)) {
      throw new BadRequestError('Missing account configuration');
    }

    const marketplace = req.query.marketplace as string;
    const region = amazonMWSMarketplaces[marketplace].region;

    switch (region) {
      case 'na':
        return url;
      case 'eu':
        return url.replace('sellercentral', 'sellercentral-europe');
      case 'fe':
        switch (marketplace) {
          case 'A39IBJ37TRP1C6': // Australia
            return url.replace('sellercentral.amazon.com', 'sellercentral.amazon.com.au');
          case 'A1VC38T7YXB528': // Japan
            return url.replace('sellercentral.amazon.com', 'sellercentral.amazon.co.jp');
          case 'A19VAU5U5O7RUS': // Singapore
            return url.replace('sellercentral.amazon.com', 'sellercentral.amazon.sg');
        }
      default:
        throw new ServerError(`Unknown handling for marketplace "${marketplace}" in region "${region}"`);
    }
  }

  async getAccessToken(
    code: any,
    grantType: GRANT_TYPE = 'client_credentials',
    extra: any = null
  ): Promise<oauth2.AccessToken> {
    console.log('extra', extra.query);

    const token = (await super.getAccessToken(extra.query ? extra.query.spapi_oauth_code : code, grantType, extra))
      .token;

    switch (
      grantType // store keys in token
    ) {
      case 'authorization_code':
        token.seller_id = extra.query.selling_partner_id;
        break;
      case 'refresh_token':
        token.seller_id = extra.token.seller_id;
        break;
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    if (req.query.amazon_callback_uri) {
      // Amazon SCPN authorization workflow ("Renew" #2867) https://developer-docs.amazon.com/sp-api/docs/amazon-seller-central-partner-network-authorization-workflow
      // if account and organization exists, add state and redirect (then amazon will send a standard token request)
      const accountId = req.query.selling_partner_id;
      const accountOrgs = await accountsService.listAccountOrganizations(`amazonmws-${accountId as string}`);

      const redirectUri =
        decodeURIComponent(req.query.amazon_callback_uri as string) +
        '?' +
        new URLSearchParams({
          redirect_uri: this.redirectUri,
          amazon_state: req.query.amazon_state as string,
          state: this.getState(accountOrgs[0].id, res),
        });

      res.redirect(redirectUri);
    } else {
      // Website authorization workflow https://developer-docs.amazon.com/sp-api/docs/website-authorization-workflow
      return super.tokenRequest(req, res);
    }
  }

  async userMarketplaces(account: AmazonMWSAccount) {
    const marketplacesReq: DataResponse = await this.request(account, 'sellers', 'search', {
      operation: 'sellers.getMarketplaceParticipations',
    });
    const marketplacesRes = marketplacesReq.data;

    return subsetFields(
      marketplacesRes.map((m: any) => m.marketplace.id),
      Object.keys(amazonMWSMarketplaces)
    );
  }

  client(account: AmazonMWSAccount) {
    const marketplace = account.marketplace; // default marketplace

    // @ts-ignore
    return new SellingPartnerAPI({
      region: amazonMWSMarketplaces[marketplace].region,
      refresh_token: 'Mock', // our system refresh tokens, do not want to share this for nothing
      access_token: account.token.access_token,
      credentials: {
        SELLING_PARTNER_APP_CLIENT_ID: this.config.clientId,
        SELLING_PARTNER_APP_CLIENT_SECRET: 'Mock',
        AWS_ACCESS_KEY_ID: this.config.aws_access_key_id,
        AWS_SECRET_ACCESS_KEY: this.config.aws_secret_access_key,
        AWS_SELLING_PARTNER_ROLE: this.config.aws_selling_partner_role,
      },
      options: {
        auto_request_throttled: false,
      },
      endpoints_versions: {
        reports: '2021-06-30',
      },
    });
  }

  // support regular pagination for non-report entities
  async requestSync(
    account: AmazonMWSAccount,
    type: string,
    method: string,
    otherParams: any = {}
  ): Promise<DataResponse> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    const started = Date.now();

    let data: any[] = [];
    while (pagination) {
      if (pagination.page) {
        otherParams.query.NextToken = pagination.page;
      }

      let req: DataResponse;
      try {
        if ((Date.now() - started) / 1000 / 60 > 6) {
          // run sync 6 minutes and then create new run
          console.log('in before timeout');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }

        req = await this.request(account, type, method, otherParams);
      } catch (e) {
        if (e instanceof TryAgainSoonError) {
          console.log('in tryAgainSoon');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }
        throw e;
      }

      data = data.concat(req.data);

      pagination = req.extras.length > 0 ? (req.extras[0] as PaginationComplexResponse) : null;
    }

    return new DataResponse(data);
  }

  async request(account: AmazonMWSAccount, type: string, method: string, otherParams: any = {}): Promise<DataResponse> {
    if (account.token.keys) {
      // #1663 added 2021-05-06
      throw new AuthorizationError(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
    }

    console.info('requesting Amazon SP', account.token, type, method, otherParams);

    const sellingPartner = this.client(account);

    let json, data;
    try {
      json = await sellingPartner.callAPI(otherParams);
    } catch (e) {
      console.error(e);
      if (
        e.message.indexOf('exceeding limit of 17 per 5 minutes') > -1 || // creating report request limit
        (type === 'reports' &&
          method === 'submit' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.indexOf('You exceeded your quota') > -1)) || // creating report failed because of throttling
        (type === 'finances' &&
          method === 'search' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.indexOf('You exceeded your quota') > -1))
      ) {
        throw new TryAgainSoonError(e.message);
      }
      if (e.OriginalError && e.OriginalError.Code === 'AccessDenied') {
        // TODO old MWS API error structure, will update when seeing it again
        throw new AuthorizationError(
          'Please ensure you have minimum required access to the Amazon Account to get data. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/connecting-to-amazon-mws'
        ); // readable authorization error #2499
      }
      throw new Error(e.message);
    }

    const extras = [];
    let nextToken;
    switch (type) {
      case 'finances': // fees request (only shipment events)
        nextToken = json.NextToken;
        data = json.FinancialEvents.ShipmentEventList;
        json = Array.isArray(data) ? data : [data]; // if one item it is an object, not array

        if (nextToken) {
          // fees pagination
          extras.push(new PaginationComplexResponse(nextToken));
        }
        break;
    }

    return new DataResponse(json, extras);
  }

  async account(token: oauth2.Token, organizationRef?: FirebaseFirestore.DocumentReference, extra?: Dictionary) {
    if (!extra) {
      return {id: token.seller_id} as any; // for existing account, renew app access via UI #2867
    }

    return {
      id: token.seller_id,
      name: `${extra.name} (${token.seller_id})`,
      marketplace: extra.marketplace,
      email: null,
      photoURL: null,
      isFBA: extra.isFBA,
    };
  }
}
