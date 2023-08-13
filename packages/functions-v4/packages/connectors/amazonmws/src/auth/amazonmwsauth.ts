import {TwoStepAuth} from '@pma-functions/connectors-base/src/auth/two-step.auth';
import {AuthDetails} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {AmazonMwsAccount} from '../amazonmws.account';
import {AmazonMwsAPIClient} from '../api/amazonmws.api';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';
import {amazonMWSMarketplaces, clientId} from '../connectors/amazonmws/constants';
import * as express from 'express';
import * as httpErrors from 'http-errors';
import {GRANT_TYPE} from '@pma/shared/interfaces/oauth';
import * as oauth2 from 'simple-oauth2';
import {accountsService} from '@pma-functions/core/src/services';
import {DocumentReference} from '@firebase/firestore-types';
import {OrganizationDocument} from '@pma/shared/types/organization';

const application_id = 'amzn1.sp.solution.02320ae3-67cb-455b-ac17-7015e9c88e01';

const amazonMwsCredentialsFields: ConfigItem[] = [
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
];

export class Amazonmwsauth extends TwoStepAuth<AmazonMwsAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  authDetails: AuthDetails = new AuthDetails(this.type, amazonMwsCredentialsFields);

  constructor() {
    super('amazonmws', {
      clientId,
      clientSecret: process.env.AMAZONMWS_CLIENT_SECRET!,
      tokenHost: 'https://api.amazon.com',
      tokenPath: '/auth/o2/token',
      authorizationHost: 'https://sellercentral.amazon.com',
      authorizationPath: '/apps/authorize/consent',
    });
  }

  additionalRedirectAuthFields = {
    application_id,
  };

  async authorizeURL(organizationId: string, req: express.Request, res: express.Response): Promise<string> {
    if (!req.query.marketplace || !req.query.name || !('isFBA' in req.query)) {
      throw new httpErrors.BadRequest('Missing account configuration');
    }

    const url = await super.authorizeURL(organizationId, req, res);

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
        throw new httpErrors.InternalServerError(
          `Unknown handling for marketplace "${marketplace}" in region "${region}"`
        );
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

  static getClient(account: Partial<AmazonMwsAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new AmazonMwsAPIClient(account as AmazonMwsAccount);
  }

  async account(
    token: Token,
    organizationRef?: DocumentReference<OrganizationDocument>,
    extra?: Dictionary
  ): Promise<any> {
    if (!extra) {
      return {id: token.seller_id}; // for existing account, renew app access via UI #2867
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
