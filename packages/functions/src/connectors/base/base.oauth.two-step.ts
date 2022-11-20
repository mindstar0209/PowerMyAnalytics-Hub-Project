import {ProviderAccountDocument} from './account.document';
import {OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import {defaultCredentialsFields, OAuthDetailsProvider} from './base.oauth.credentials';
import {ConnectorGrantOAuthProvider, GrantAuthenticationConfig} from './base.oauth.grant';
import * as express from 'express';
import {TempService} from '../../services/temp.service';
import * as functions from 'firebase-functions';

export type TwoStepAuthenticationConfig = GrantAuthenticationConfig;

export abstract class ConnectorTwoStepOAuthProvider<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends TwoStepAuthenticationConfig = TwoStepAuthenticationConfig
> extends ConnectorGrantOAuthProvider<T, R> {
  oAuthType = OAUTH_TYPES.TWO_STEP;

  providerDetails = new OAuthDetailsProvider(this, defaultCredentialsFields);

  async getAuthorizeURL(req: express.Request, res: express.Response): Promise<string> {
    const url = await super.getAuthorizeURL(req, res);

    // Save the additional request query parameters for this state.
    const state = new URL(url).searchParams.get('state');
    if (!state) {
      throw new Error('State not found');
    }
    await TempService.set(state, req.query);

    return url;
  }

  exports(runTimeOpts: functions.RuntimeOptions): any {
    return {
      ...super.exports(runTimeOpts),
      ...this.providerDetails.exports(runTimeOpts),
    };
  }
}
