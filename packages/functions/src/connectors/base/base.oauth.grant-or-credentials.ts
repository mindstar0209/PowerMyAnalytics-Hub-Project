import {ProviderAccountDocument} from './account.document';
import {OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import {GrantAuthenticationConfig} from './base.oauth.grant';
import {ConnectorTwoStepOAuthProvider} from './base.oauth.two-step';
import * as express from 'express';
import * as oauth2 from 'simple-oauth2';

export type ConnectorGrantOrCredentialsConfig = GrantAuthenticationConfig;

export abstract class ConnectorGrantOrCredentialsOAuthProvider<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  R extends ConnectorGrantOrCredentialsConfig = ConnectorGrantOrCredentialsConfig
> extends ConnectorTwoStepOAuthProvider<T, R> {
  oAuthType = OAUTH_TYPES.GRANT_OR_CREDENTIALS;

  async tokenRequest(req: express.Request, res: express.Response): Promise<void> {
    if (req.query.organizationId) {
      // Client Credentials
      const {token}: oauth2.AccessToken = await this.getAccessToken(req.query, 'client_credentials');
      await this.createAccount(req.query.organizationId as string, token);
      res.status(201).send('');
    } else {
      // User Grant
      return super.tokenRequest(req, res);
    }
  }
}
