import {AdRollAPIClient} from './adroll.api';
import {AdRollAccount} from '../adroll.account';
import * as httpErrors from 'http-errors';
import {AdRollAuth} from '../auth/adroll.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';

describe('AdRoll API', () => {
  let account: AdRollAccount;
  let client: AdRollAPIClient;
  const auth = new AdRollAuth();

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('adroll-UMHTOPL7LFHCLCTWO6VMER');
    account = await auth.getAccount(accountSnapshot);
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new AdRollAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new AdRollAPIClient({token: {access_token: '123'}} as unknown as AdRollAccount);
    await expect(badClient.getOrganization()).rejects.toThrow(
      new httpErrors.Unauthorized("apiproxy:8: The access token you provided isn't valid. Obtain a new access token.")
    );
  });

  it('should get organization information', async () => {
    const me = await client.getOrganization();

    expect(me.api_request_limit).toEqual(30);
    expect(me.created_date).toEqual('2015-03-17 21:17:20');
    expect(me.eid).toEqual('UMHTOPL7LFHCLCTWO6VMER');

    expect(me.name).toEqual(account.name);
  });

  it('should get advertisables information', async () => {
    const advertisables = await client.advertisables();

    expect(advertisables.length).toEqual(1);
    const temp = advertisables[0];

    expect(temp.eid).toEqual('YHFU3G2UI5DPBGQVB6KCN4');
    expect(temp.name).toEqual(account.name);
    expect(temp.currency).toEqual('USD');
  });

  it('should return adverisables report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const eid = 'YHFU3G2UI5DPBGQVB6KCN4';
    const currency = 'USD';
    const advertisablesReport = await client.advertisablesReport(eid, dateRange, currency);

    expect(advertisablesReport.data).toBeDefined();
  });

  it('should return campaigns report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const eid = 'YHFU3G2UI5DPBGQVB6KCN4';
    const currency = 'USD';
    const campaignsReport = await client.campaignsReport(eid, dateRange, currency);

    expect(campaignsReport.data).toBeDefined();
  });

  it('should get ads report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const eid = 'YHFU3G2UI5DPBGQVB6KCN4';
    const currency = 'USD';
    const adsReport = await client.adsReport(eid, dateRange, currency);

    expect(adsReport.data).toBeDefined();
  });

  it('should get domain report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const eid = 'YHFU3G2UI5DPBGQVB6KCN4';
    const currency = 'USD';
    const domainReport = await client.domainReport(eid, dateRange, currency);

    expect(domainReport.data).toBeDefined();
  });
});
