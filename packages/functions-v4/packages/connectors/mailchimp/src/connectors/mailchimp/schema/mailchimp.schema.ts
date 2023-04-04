import {ConnectorSchema} from '@pma-functions/connectors-base/src/connector/schema/connector.schema';

export class MailChimpConnectorSchema extends ConnectorSchema {
  legacyDateColumn = 'day';
}
