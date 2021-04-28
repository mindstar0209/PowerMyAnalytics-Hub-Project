import {ProviderAccountDocument} from './account.document';
import {OAUTH_TYPES} from '../../../../shared/interfaces/oauth';
import {defaultCredentialsFields, OAuthDetailsProvider} from './base.oauth.credentials';
import {ConnectorGrantOAuthProvider, GrantAuthenticationConfig} from './base.oauth.grant';


export type TwoStepAuthenticationConfig = GrantAuthenticationConfig

export abstract class ConnectorTwoStepOAuthProvider<T extends ProviderAccountDocument = ProviderAccountDocument, R extends TwoStepAuthenticationConfig = TwoStepAuthenticationConfig> extends ConnectorGrantOAuthProvider<T, R> {
  oAuthType = OAUTH_TYPES.TWO_STEP;

  providerDetails = new OAuthDetailsProvider(this, defaultCredentialsFields);

  exports(): any {
    return {
      ...super.exports(),
      ...this.providerDetails.exports()
    };
  }
}
