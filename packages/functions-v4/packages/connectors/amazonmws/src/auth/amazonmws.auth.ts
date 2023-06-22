import {TwoStepAuth} from '@pma-functions/connectors-base/src/auth/two-step.auth';
import {AuthDetails, defaultCredentialsFields} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {AmazonMwsAccount} from '../amazonmws.account';
import {AmazonMwsAPIClient} from '../api/amazonmws.api';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class AmazonMwsAuth extends TwoStepAuth<AmazonMwsAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat('')
  );

  constructor() {
    super('amazonmws', {
      clientId: 'amzn1.application-oa2-client.6ab03c81472c47f691f0f56b3eeb032e',
      clientSecret: process.env.AMAZONMWS_CLIENT_SECRET!,
      tokenHost: 'https://api.amazon.com',
      tokenPath: '/auth/o2/token',
      authorizationHost: 'https://sellercentral.amazon.com',
      authorizationPath: '/apps/authorize/consent',
      application_id: 'amzn1.sp.solution.02320ae3-67cb-455b-ac17-7015e9c88e01',
      aws_access_key_id: 'AKIAQMI26I5PM3AOTZOK',
      aws_secret_access_key: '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',
      aws_selling_partner_role: 'arn:aws:iam::026363184990:role/SellingPartnerAPIRole',
      developerId: '151156438640',
      pmaKeys: {
        na: {id: 'AKIAJN5QEWFQKMCFSS6A', secret: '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'},
        eu: {id: 'AKIAIP5EJMXICKTTPGFA', secret: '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'},
        fe: {id: 'AKIAJ4RV6PKEAZJAXMCQ', secret: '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'},
      },
    });
  }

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
