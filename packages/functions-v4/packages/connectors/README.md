# README

## Provider Setup

For a provider `$PROVIDER`, create a package named `@pma-functions/connectors-provider` in the `$PROVIDER` directory.

Then, create a file `$PROVIDER/provider/$PROVIDER.provider.ts` which includes metadata and authentication.


### Metadata

Defines the title, color scheme, as well as optional additional properties. 

### Authentication

In the `$PROVIDER/provider/$PROVIDER.provider.ts` file which includes metadata and authentication.

In the `$PROVIDER/auth/$PROVIDER.auth.ts` file, implement some authentication scheme, for example:
- [User Grant](mailchimp/src/auth/mailchimp.auth.ts)
- [Client Credentials](TODO)
- [Two-Step](TODO)
- [Grant-or-Credentials](TODO)

Please include a comment with relevant links to the oauth application for that provider (for ease of finding the relevant app).


##### Endpoints:
- `connectors-$PROVIDER/auth/fields` - when requiring additional user input in the hub (e.g. credentials)
- `connectors-$PROVIDER/auth/redirect` - for redirecting to a third-party authentication screen (e.g user-grant)
- `connectors-$PROVIDER/auth/token` - always required, to get the user's access token after any auth process


## Connector Setup

For a connector `$CONNECTOR` related to the provider `$PROVIDER`, create a directory `$PROVIDER/connectors/$CONNECTOR`.

### Connector

Create a class in `$CONNECTOR.connector.ts` extending [Connector](base/src/connector/connector.ts).

### Config

TODO

### Reports

TODO



-----

Next steps:

1. Connector should export HTTP endpoint for config, schema, report
