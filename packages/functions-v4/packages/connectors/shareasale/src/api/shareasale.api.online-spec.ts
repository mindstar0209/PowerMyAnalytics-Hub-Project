import {ShareASaleAPIClient} from './shareasale.api';
import {ShareASaleAccount} from '../shareasale.account';
import * as httpErrors from 'http-errors';

describe('ShareASale API', () => {
  // shareasale-29056
  // Warning Do not use very often, limit of 1000 requests per month per account
  const account = {
    token: {
      token: 'RIa4vc0v2STbya8a',
      apiSecret: 'UZi4oc2x1EZwuf6rKIu7wd2p0BNkoc7g',
      merchantId: '29056',
    },
  } as unknown as ShareASaleAccount;

  let client: ShareASaleAPIClient;

  beforeEach(() => {
    client = new ShareASaleAPIClient(account);
  });

  it('should verify client credentials', async () => {
    const verified = await client.verifyCredentials();
    expect(verified).toBeTruthy();
  });

  it('should fail verifying credentials with bad client token', async () => {
    const badClient = new ShareASaleAPIClient({
      token: {
        token: 'xyz',
        apiSecret: 'UZi4oc2x1EZwuf6rKIu7wd2p0BNkoc7g',
        merchantId: '29056',
      },
    } as unknown as ShareASaleAccount);
    await expect(badClient.verifyCredentials()).rejects.toThrow(httpErrors.Unauthorized);
  });

  it('should fail verifying credentials with bad client api secret', async () => {
    const badClient = new ShareASaleAPIClient({
      token: {
        token: 'RIa4vc0v2STbya8a',
        apiSecret: 'xyz',
        merchantId: '29056',
      },
    } as unknown as ShareASaleAccount);
    await expect(badClient.verifyCredentials()).rejects.toThrow();
  });

  it('should fail verifying credentials with bad client merchant id', async () => {
    const badClient = new ShareASaleAPIClient({
      token: {
        token: 'RIa4vc0v2STbya8a',
        apiSecret: 'UZi4oc2x1EZwuf6rKIu7wd2p0BNkoc7g',
        merchantId: '123',
      },
    } as unknown as ShareASaleAccount);
    await expect(badClient.verifyCredentials()).rejects.toThrow(httpErrors.Unauthorized);
  });

  it('should get balance report', async () => {
    const report = await client.balanceReport();

    await expect(report.length).toEqual(1);
    await expect('Balance' in report.data[0]).toBeTruthy();
  });

  it('should get transactions report', async () => {
    const start = new Date('2022-11-01');
    const end = new Date('2022-11-30');

    const report = await client.transactionsReport(start, end);

    await expect(report.length).toBeGreaterThan(0);
  });

  it('should get progress report', async () => {
    const start = new Date('2022-11-01');
    const end = new Date('2022-11-30');

    const report = await client.progressReport(start, end);

    await expect(report.length).toBeGreaterThan(0);
  });
});
