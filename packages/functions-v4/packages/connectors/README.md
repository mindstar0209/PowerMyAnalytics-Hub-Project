# README

## Provider Setup

For a provider `$PROVIDER`, create a package named `@pma-functions/connectors-$PROVIDER` in the `$PROVIDER` directory.

Then, create a file `$PROVIDER/provider/$PROVIDER.provider.ts` which includes metadata and authentication.

### Metadata

Defines the title, color scheme, as well as optional additional properties.

### Authentication

In the `$PROVIDER/provider/$PROVIDER.provider.ts` file which includes metadata and authentication.

In the `$PROVIDER/auth/$PROVIDER.auth.ts` file, implement some authentication scheme, for example:

- [User Grant](mailchimp/src/auth/mailchimp.auth.ts)
- [Client Credentials](criteo/src/auth/criteo.auth.ts)
- [Two-Step](TODO)
- [Grant-or-Credentials](TODO)

Please include a comment with relevant links to the oauth application for that provider (for ease of finding the
relevant app).

##### Endpoints:

- `providers-$PROVIDER/fields` - when requiring additional user input in the hub (e.g. credentials)
- `providers-$PROVIDER/redirect` - for redirecting to a third-party authentication screen (e.g user-grant)
- `providers-$PROVIDER/token` - always required, to get the user's access token after any auth process

## Connector Setup

For a connector `$CONNECTOR` related to the provider `$PROVIDER`, create a directory `$PROVIDER/connectors/$CONNECTOR`.

### Connector

Create a class in `$PROVIDER/connectors/$CONNECTOR/$CONNECTOR.connector.ts`
extending [Connector](base/src/connector/connector.ts).

### Config

Create a class in `$PROVIDER/connectors/$CONNECTOR/config/$CONNECTOR.connector.ts`
extending [ConnectorConfig](base/src/connector/config/connector.config.ts).

Endpoint exposed as:

- `connectors-$CONNECTOR/config`

Query parameters:

- `organizationId` (required)
- `accountId` (required)
-

### Schema

Endpoint exposed as:

- `connectors-$CONNECTOR/schema`

Query parameters:

- `organizationId` (optional)
- `accountId` (optional)

### Reports

TODO
