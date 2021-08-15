# README

## Provider Setup

For a provider `$PROVIDER`, create a package named `@pma-functions/connectors-provider` in the `$PROVIDER` directory.

### Authentication

In the `$PROVIDER/provider` directory, create a `provider.auth.ts` file which implements some authentication process.

Please include a comment with a link to the oauth application for that provider (for ease of finding the relevant app).

##### User Grant Example
```ts
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';

export class MailchimpAuth extends UserGrantAuth {
  /***
   * Authentication App: https://us9.admin.mailchimp.com/account/oauth2/client?id=172196012118
   * Admin Users: AmitMY (amitmoryossef@gmail.com)
   * Can emulate redirect: No, app can only setup 1 redirect
   */

  constructor(provider: Provider) {
    super(provider, {
      clientId: '172196012118',
      clientSecret: '60404ace2ebe272a0258ecfb55643c6a2b2fff079ac20b242c',
      tokenHost: 'https://login.mailchimp.com/oauth2/',
      tokenPath: 'token',
      authorizationPath: 'authorize'
    });
  }
}
```

##### Clients Credentials Example

```ts

```

