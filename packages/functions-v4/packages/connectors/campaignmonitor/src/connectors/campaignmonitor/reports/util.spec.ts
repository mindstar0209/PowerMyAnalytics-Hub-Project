import {validateSubAccount} from './util';
import * as httpErrors from 'http-errors';

describe('CampaignMonitor utils', () => {
  it('should throw bad request error if client not found', async () => {
    const badAccount = {
      id: 'testy-tester@testercloud-com',
      clients: ['123456789', '987654321'],
    } as any;
    expect(() => validateSubAccount(badAccount, {type: 'mock', client_id: '123'})).toThrow(
      new httpErrors.BadRequest('Client not found')
    );
  });
});
