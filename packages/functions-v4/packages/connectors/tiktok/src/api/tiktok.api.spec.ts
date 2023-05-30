import {TikTokAPIClient} from './tiktok.api';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('TikTok API (offline)', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  beforeAll(() => {
    TikTokAPIClient.rtdb = testEnvironment.database;
  });

  it('should initialize rtdb', () => {
    expect(TikTokAPIClient.rtdb).toBeDefined();
  });

  // TODO check lock functionality
});
