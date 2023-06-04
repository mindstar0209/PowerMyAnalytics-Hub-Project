import {TikTokAPIClient} from './tiktok.api';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokAccount} from '../tiktok.account';

describe('TikTok API (offline)', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let client: TikTokAPIClient;

  beforeAll(() => {
    TikTokAPIClient.rtdb = testEnvironment.database;

    const account = {id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;
    client = new TikTokAPIClient(account);
  });

  it('should initialize rtdb', () => {
    expect(TikTokAPIClient.rtdb).toBeDefined();
  });

  it('should pass rtdb', async () => {
    const canRun = await client.APILockRetryTime();
    expect(canRun).toBe(0);
  });

  it('should lock rtdb', async () => {
    let canRun;
    for (let i = 0; i <= 10; i++) {
      canRun = await client.APILockRetryTime();
    }
    expect(canRun).toBeGreaterThan(0);
  });

  it('should reset lock rtdb', async () => {
    let canRun;
    for (let i = 0; i <= 10; i++) {
      canRun = await client.APILockRetryTime();
    }
    await client.ref.child('sec').set(Math.floor(Date.now() / 1000) - 540);
    canRun = await client.APILockRetryTime();

    expect(canRun).toBe(0);
  });
});
