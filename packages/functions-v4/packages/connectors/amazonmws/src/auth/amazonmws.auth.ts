import {TwoStepAuth} from '@pma-functions/connectors-base/src/auth/two-step.auth';
import {AuthDetails} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {AmazonMwsAccount} from '../amazonmws.account';
import {AmazonMwsAPIClient} from '../api/amazonmws.api';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '@pma/shared/types/connector';
import {amazonMWSMarketplaces} from '../connectors/amazonmws/constants';

export const clientId = 'amzn1.application-oa2-client.6ab03c81472c47f691f0f56b3eeb032e';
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

export class AmazonMwsAuth extends TwoStepAuth<AmazonMwsAccount> {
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
      // developerId: '151156438640',
      // pmaKeys: {
      //   na: {id: 'AKIAJN5QEWFQKMCFSS6A', secret: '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'},
      //   eu: {id: 'AKIAIP5EJMXICKTTPGFA', secret: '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'},
      //   fe: {id: 'AKIAJ4RV6PKEAZJAXMCQ', secret: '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'},
      // },
    });
  }

  additionalRedirectAuthFields = {
    application_id,
  };

  static getClient(account: Partial<AmazonMwsAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new AmazonMwsAPIClient(account as AmazonMwsAccount);
  }

  async account(token: Token, extra?: Dictionary): Promise<any> {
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
