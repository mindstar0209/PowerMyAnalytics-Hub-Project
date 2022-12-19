import {AdRollAPIClient} from './adroll.api';
import {AdRollAccount, AdRollSubAccount} from '../adroll.account';
import * as httpErrors from 'http-errors';
import {AdRollAuth} from '../auth/adroll.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';

describe('AdRoll API', () => {
  let account: AdRollAccount;
  let advertisable: AdRollSubAccount;
  let client: AdRollAPIClient;
  const auth = new AdRollAuth();

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('adroll-YMIY7O7IXVDJDM3SB6WNM5');
    account = await auth.getAccount(accountSnapshot);
    advertisable = {currency: 'USD', name: 'Powermyanalytics', eid: 'ID2OIZS4VFA3HHNRCCAEU5'};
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

    expect(me.eid).toEqual(account.id);
    expect(me.name).toEqual(account.name);
  });

  it('should get advertisables information', async () => {
    const advertisables = await client.advertisables();

    expect(advertisables.every(datum => datum['eid'])).toBeTruthy();
    expect(advertisables.every(datum => datum['name'])).toBeTruthy();
    expect(advertisables.length).toEqual(1);

    expect(advertisables[0].eid).toEqual(advertisable.eid);
    expect(advertisables[0].name).toEqual(advertisable.name);
    expect(advertisables[0].currency).toEqual(advertisable.currency);
  });

  it('should return adverisables report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const advertisablesReport = await client.advertisablesReport(advertisable.eid, dateRange, advertisable.currency);

    expect(advertisablesReport.data).toBeDefined();
  });

  it('should return campaigns report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const campaignsReport = await client.campaignsReport(advertisable.eid, dateRange, advertisable.currency);

    expect(campaignsReport.data).toBeDefined();
  });

  it('should get ads report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const adsReport = await client.adsReport(advertisable.eid, dateRange, advertisable.currency);

    expect(adsReport.data).toBeDefined();
  });

  it('should get domain report', async () => {
    const dateRange = {start: new Date('2022-04-25'), end: new Date('2022-04-27')};
    const domainReport = await client.domainReport(advertisable.eid, dateRange, advertisable.currency);

    expect(domainReport.data).toBeDefined();
  });
});
