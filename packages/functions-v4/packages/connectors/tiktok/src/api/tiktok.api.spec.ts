import {TikTokAPIClient} from './tiktok.api';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokAccount} from '../tiktok.account';

describe('TikTok API (offline)', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let client: TikTokAPIClient;
  let lock: any;

  beforeAll(() => {
    TikTokAPIClient.rtdb = testEnvironment.database;

    const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;
    client = new TikTokAPIClient(account);

    const currentSec = Math.floor(Date.now() / 1000);
    lock = {sec: currentSec, count: 9};
  });

  it('should initialize rtdb', () => {
    expect(TikTokAPIClient.rtdb).toBeDefined();
  });

  it('should initialize rtdb', async () => {
    const transactionSpy = jest.spyOn(client.ref, 'transaction');
    transactionSpy.mockImplementation(callback => {
      return callback(lock);
    });

    const result = await client.APILockRetryTime();
    expect(result).toBe(0);
  });

  it('should initialize rtdb', async () => {
    lock.count = 10;
    const transactionSpy = jest.spyOn(client.ref, 'transaction');
    transactionSpy.mockImplementation(callback => {
      return callback(lock);
    });

    const result = await client.APILockRetryTime();
    expect(result).toBeGreaterThan(10);
  });
});
