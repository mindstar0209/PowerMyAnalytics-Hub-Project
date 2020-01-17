declare var OAuth2, HtmlService, PropertiesService;

interface Service {
  handleCallback(request);

  hasAccess(): boolean;

  reset();

  getAuthorizationUrl(): string;

  getAccessToken(): string;
}

class OAuthDataConnector {
  readonly backend = 'https://us-central1-pma-auth-dev.cloudfunctions.net/';
  readonly oldBackend = 'https://us-central1-pma-auth.cloudfunctions.net/';

  readonly oAuth = {
    serviceName: 'pma', // Authentication service
    type: 'OAUTH2', // oAuth type
    clientId: 'PMA-GDS-YW1pdA', // Public client/application ID
    clientSecret: '79ca3fdc7d11e22763adaa6c08e31c1c99eababe', // Private key/secret
    authorizationURL: 'http://localhost:4200/organizations/?provider=' + this.provider, // Authorization URL
    tokenURL: this.backend + 'http-thirdParty-token' // Access token URL

    // Old URLs
    // authorizationURL: 'https://auth.powermyanalytics.com/auth/' + this.provider, // Authorization URL
    // tokenURL: this.backend + 'dataStudio-auth', // Access token URL
  };

  constructor(protected readonly provider: string) {
  }

  getAuthType() {
    return {type: this.oAuth.type};
  }

  getOAuthService(): Service { // This builds an OAuth2 service
    return OAuth2.createService(this.oAuth.serviceName)
      .setAuthorizationBaseUrl(this.oAuth.authorizationURL)
      .setTokenUrl(this.oAuth.tokenURL)
      .setClientId(this.oAuth.clientId)
      .setClientSecret(this.oAuth.clientSecret)
      .setPropertyStore(PropertiesService.getUserProperties())
      .setScope(this.oAuth.serviceName)
      .setCallbackFunction('authCallback')
      .setParam('approval_prompt', 'force');
  }

  authCallback(request) { // returns the OAuth2Service
    const autoClose = '<script>if (window.top) { window.top.close() }</script>';
    const authorized = this.getOAuthService().handleCallback(request);
    if (authorized) {
      return HtmlService.createHtmlOutput('Success! You can close this tab.' + autoClose);
    }
    return HtmlService.createHtmlOutput('Denied. You can close this tab');
  }

  isAuthValid() {
    const service = this.getOAuthService();
    return service ? service.hasAccess() : false;
  }

  resetAuth() { // This will allow the user to re-authenticate with the external OAuth2 provider.
    this.getOAuthService().reset();
  }

  get3PAuthorizationUrls() { // Returns the authorization url if service is defined.
    const service = this.getOAuthService();
    return service ? service.getAuthorizationUrl() : false;
  }
}
