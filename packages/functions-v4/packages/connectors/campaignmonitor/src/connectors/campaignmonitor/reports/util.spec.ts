import {getTodayDate, validateClient} from './util';
import * as httpErrors from 'http-errors';

describe('util methods', () => {
  it('should throw bad request if client not found', async () => {
    const badAccount = {
      id: 'testy-tester@testercloud-com',
      clients: ['123456789', '987654321'],
    } as any;
    expect(() => validateClient(badAccount, {client_id: '111111111', type: 'mock'})).toThrow(
      new httpErrors.BadRequest('Client not found')
    );
  });

  it('should generate today`s date', async () => {
    expect(getTodayDate()).toBeInstanceOf(Date);
  });
});
