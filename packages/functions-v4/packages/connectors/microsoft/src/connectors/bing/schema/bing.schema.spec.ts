import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BingConnectorSchema} from './bing.schema';
import {MicrosoftAccount} from '../../../microsoft.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('BingConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: BingConnectorSchema;
  let account: MicrosoftAccount;
  const config: Dictionary<any> = {account: new Set(['1'])};
  beforeEach(() => {
    schema = new BingConnectorSchema('bing', testEnvironment.database, [], new Set());
    account = {
      activeAccounts: [{Id: '1', currency: 'ILS'}],
    } as unknown as MicrosoftAccount;
  });

  it('should create', () => {
    expect(schema).toBeTruthy();
  });

  it('should not add schema items', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  it('should customize schema items dependencies', async () => {
    const items: Schema = [
      {name: 'unrelated'},
      {name: 'DestinationUrl_utm_campaign'},
      {name: 'DestinationUrl_utm_content'},
      {name: 'DestinationUrl_utm_term'},
    ] as any;
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([
      {name: 'unrelated'},
      {
        name: 'DestinationUrl_utm_campaign',
        dependencies: ['CampaignName', 'account'],
      },
      {
        name: 'DestinationUrl_utm_content',
        dependencies: ['AdGroupName', 'account'],
      },
      {
        name: 'DestinationUrl_utm_term',
        dependencies: ['Keyword', 'account'],
      },
    ]);
  });

  it('should get account currency', () => {
    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });
});
