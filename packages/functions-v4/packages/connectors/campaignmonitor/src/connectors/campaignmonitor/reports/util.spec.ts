import {validateSubAccount} from './util';
import * as httpErrors from 'http-errors';

describe('CampaignMonitor utils', () => {
  it('should throw bad request error if client not found', async () => {
    const badAccount = {
      id: 'testy-tester@testercloud-com',
      clients: ['123456789', '987654321'],
    } as any;
    expect(() => validateSubAccount(badAccount, {client_id: '111111111', type: 'mock'})).toThrow(
      new httpErrors.BadRequest('Client not found')
    );
  });
});
