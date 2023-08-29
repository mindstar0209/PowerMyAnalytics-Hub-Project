import {Schema} from '@pma/shared/types/connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {CampaignMonitorConnectorSchema} from './campaignmonitor.schema';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';

describe('CampaignMonitorConnectorSchema', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let schema: CampaignMonitorConnectorSchema;
  let account: CampaignMonitorAccount;
  const config: Dictionary<any> = {
    client_id: new Set(),
  };

  beforeEach(() => {
    schema = new CampaignMonitorConnectorSchema('campaignmonitor', testEnvironment.database, [], new Set());
    account = {
      clients: [
        {id: '123', name: '123-test', currency: 'ILS'},
        {id: '456', name: '456-test', currency: 'CHF'},
      ],
    } as unknown as CampaignMonitorAccount;
  });

  it('should create', () => {
    expect(schema).toBeDefined();
  });

  it('should not customize schema', async () => {
    const items: Schema = [];
    const result = await schema.customize(items, config, account);
    expect(result).toEqual([]);
  });

  it('should get correct client currency with requested sub-account', () => {
    const config = {client_id: new Set(['123'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS']);
  });

  it('should get clients currency with two requested sub-accounts', () => {
    const config = {client_id: new Set(['123', '456'])} as Dictionary<any>;
    expect(schema.getCurrency(config, account)).toEqual(['ILS', 'CHF']);
  });

  fit('should return empty array if account missing fields', () => {
    const badAccount: CampaignMonitorAccount = {
      clients: [{client_id: '123', name: '', currency: ''}],
    } as unknown as CampaignMonitorAccount;
    expect(schema.getCurrency({}, badAccount)).toEqual([]);
  });

  it('should fail to get account currency with a missing requested sub-account', () => {
    const config = {client_id: new Set(['123', '789'])} as Dictionary<any>;
    expect(() => schema.getCurrency(config, account)).toThrow(
      new httpErrors.BadRequest('Can not access one or more of these campaign monitor accounts. Please reconnect. |')
    );
  });

  it('config should override account currency', () => {
    const config = {currency: 'USD'};
    expect(schema.getCurrency(config, account)).toEqual('USD');
  });

  it('should return null when no config currency or account currency', () => {
    expect(schema.getCurrency(config, undefined)).toEqual(null);
  });
});
