export class MailchimpAuth extends CredentialsAuth {
  constructor() {
    // https://us9.admin.mailchimp.com/account/oauth2/client?id=172196012118
    // Mailchimp app can only setup 1 redirect
    super({
      clientId: '172196012118',
      clientSecret: '60404ace2ebe272a0258ecfb55643c6a2b2fff079ac20b242c',
      tokenHost: 'https://login.mailchimp.com/oauth2/',
      tokenPath: 'token',
      authorizationPath: 'authorize'
    });
  }
}
