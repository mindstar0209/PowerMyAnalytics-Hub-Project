import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotConnectorSchema} from './hubspot.schema';
import {HubspotAccount} from '../../../hubspot.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('HubspotConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: HubspotConnectorSchema;
  let account: HubspotAccount;
  const config: Dictionary<any> = {};

  beforeEach(() => {
    schema = new HubspotConnectorSchema('hubspot', testEnvironment.database, [], new Set());
    account = {} as unknown as HubspotAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should customize schema from custom properties', async () => {
    const items: Schema = [];
    account.customproperties = {
      companies: [
        {
          description: 'test_description',
          label: 'test_label',
          name: 'test_name',
          type: 'enumeration',
        },
      ],
    };

    const result = await schema.customize(items, config, account);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should customize schema from custom objects', async () => {
    const items: Schema = [];
    account.customObjects = {
      interim_sales_tracking: {
        id: 'test_id',
        name: 'test_name',
        properties: [
          {
            description: 'test_description',
            label: 'test_label',
            name: 'test_name',
            type: 'test_type',
          },
        ],
        searchableProperties: ['total_sale_amount', 'sale_name'],
      },
    };

    const result = await schema.customize(items, config, account);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should not customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  it('should get account currency', () => {
    expect(schema.getCurrency(config, account)).toBeNull();
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
