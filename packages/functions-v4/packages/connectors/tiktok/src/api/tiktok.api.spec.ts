import {TikTokAPIClient} from './tiktok.api';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TikTokAccount} from '../tiktok.account';
import {wait} from '@pma/shared/utils/wait/wait';
import {PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';

describe('TikTok API (offline)', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let client: TikTokAPIClient;
  const pageInfo = {data: {page_info: {page: 2000, total_page: 2001}}, code: 0};

  beforeAll(() => {
    TikTokAPIClient.rtdb = testEnvironment.database;
  });

  beforeEach(async () => {
    const account = {token: 'abc', id: '123456', advertisers: [{id: '123'}, {id: '456'}]} as unknown as TikTokAccount;

    client = new TikTokAPIClient(
      account,
      jest.fn().mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,

          json: () => Promise.resolve(pageInfo),
        })
      )
    );
  });

  it('should initialize rtdb', () => {
    expect(TikTokAPIClient.rtdb).toBeDefined();
  });

  it('should not wait when lock is empty', async () => {
    const waitTime = await client.APILockRetryTime();
    expect(waitTime).toBe(0);
  });

  it('should wait when lock is maxed out', async () => {
    const promises = [];

    for (let i = 0; i < 27; i++) {
      promises.push(client.APILockRetryTime());
    }
    await Promise.all(promises);

    const waitTime = await client.APILockRetryTime();
    expect(waitTime).toBeGreaterThan(0);
  });

  it('should unlock after one second', async () => {
    const promises = [];
    for (let i = 0; i < 27; i++) {
      promises.push(client.APILockRetryTime());
    }
    await Promise.all(promises);
    let waitTime = await client.APILockRetryTime();
    expect(waitTime).toBeGreaterThan(0);

    await wait(1000);
    waitTime = await client.APILockRetryTime();

    expect(waitTime).toBe(0);
  });

  describe('TikTok API (fetch)', () => {
    it('should pass extras to report', async () => {
      const expectedExtras = [new PaginationComplexResponse({page: 2001})];

      const res = await client.request('Mock');

      expect(res.extras).toEqual(expectedExtras);
    });

    it('should not return extras when last page', async () => {
      pageInfo.data.page_info.total_page = 2000; // override the total page
      const res = await client.request('Mock');

      expect(res.extras).toEqual([]);
    });

    it('should throw unauthorized error', async () => {
      pageInfo.code = 40105;

      await expect(() => client.request('Mock')).rejects.toThrow(new httpErrors.Unauthorized());
    });

    it('should throw unauthorized error in accounts method', async () => {
      pageInfo.code = 40105;

      await expect(() => client.accounts()).rejects.toThrow(new httpErrors.Unauthorized());
    });
  });
});
