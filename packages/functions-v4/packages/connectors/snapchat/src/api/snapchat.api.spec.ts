import {SnapchatAccount} from '../snapchat.account';
import {SnapchatAPIClient} from './snapchat.api';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {wait} from '@pma/shared/utils/wait/wait';
import {MAX_API_CALLS_PER_SEC} from '../connectors/snapchat/constants';

describe('Snapchat API (offline)', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let client: SnapchatAPIClient;

  beforeAll(() => {
    SnapchatAPIClient.rtdb = testEnvironment.database;
    const account = {} as unknown as SnapchatAccount;
    client = new SnapchatAPIClient(account);
  });

  it('should initialize rtdb', () => {
    expect(SnapchatAPIClient.rtdb).toBeDefined();
  });

  it('should not wait when lock is empty', async () => {
    const waitTime = await client.APILockRetryTime();

    expect(waitTime).toBe(0);
  });

  it('should wait when lock is maxed out', async () => {
    const promises = [];
    for (let i = 0; i < MAX_API_CALLS_PER_SEC + 2; i++) {
      promises.push(client.APILockRetryTime());
    }

    await Promise.all(promises);
    const waitTime = await client.APILockRetryTime();

    expect(waitTime).toBeGreaterThan(0);
  });

  it('should unlock after one second', async () => {
    const promises = [];
    for (let i = 0; i < MAX_API_CALLS_PER_SEC + 1; i++) {
      promises.push(client.APILockRetryTime());
    }

    await Promise.all(promises);

    let waitTime = await client.APILockRetryTime();

    expect(waitTime).toBeGreaterThan(0);

    await wait(1000);

    waitTime = await client.APILockRetryTime();

    expect(waitTime).toBe(0);
  });
});
