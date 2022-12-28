import {MicrosoftAPIClient} from './microsoft.api';
import {MicrosoftAccount} from '../microsoft.account';
import * as httpErrors from 'http-errors';

describe('Microsoft API', () => {
  const account = {
    // This account is: /accounts/bing-94001157 (amitmoryossef@gmail.com)
    token: {
      access_token:
        'eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkExMjhDQkMtSFMyNTYiLCJ4NXQiOiI3bE1qTHIxMzdvZXF5eUlBWUpKSC1rSTNGb2siLCJ6aXAiOiJERUYifQ.MjLx1bWAFao9SNpXbqrMsOsJwUZzO1fBrUdUiEHccbd9xjvoQwHd4e1g3TDI8N9DjL4pPdoUKtDFfH0Luc8UOb-63npQUrKjUKqVHJkqCWWpOu3v6QrDmFuYgmJ4VvSdxDCps-jtwnJsOXwhgqVrOjan22Q8wGoqgIg9105o-DBJ2zP-YWo5J3_ZgMqFYPxmEgyMCVF2_tPKtl0z8BAgVkFIitjyXxD6eY0f03Lu4AoMk9fsW0IXKFM8cyXR1ZwcERxzSytqLlVZlSWy7TylGnEtQlrpXQRJiucV2t3U70hbMm7lskXQOqXDfTts1TrH-sj7T5giP78Iz1a_DMzzLQ.3Tn0Luc27Pnl2lGre5Ymiw.iiqVGtdFf8vAyktJHlStkosPIhtvlX2g-57bX0ZKCZdO06xkmdzIric6tq9ivZkbcNGGr0D71reL1wvJoTdTPIu5uOoPSblGTcUatKtM9XTWvUw-j8pzbM5GVle5UxfRIX2028g6zIjYzMObe3LUtp4gUM9If9MAN2puGDRElHivelgMsgdjoDVL5B79Bt7JoizAPaieCYQKxbUAw18BBxZY52uhfytK3Z4_dsYhcbBNfIYoktKyeyEUk4AD3vHjr4hH-5donuUaLbwV0yCYaZ6ulMeXZ8GnWWMYreQ7usnjWbPVihy72NjQegtl7cepYXFp-KEHIneVDZ2qSJpIjfAeq9zyLn3Dp9rO5-rDaA6drC2r7E9emNjV5uPTpy2C6ih-O52Z37bd2TSuhlTS-fPI7JRDPLSdbagKFDNhQ1clj1tCgHyQSkvgBySoymViCIPWx8chVluZDbomGgNTO_TvvkH1uaP8ICa0idNgDKkbcpWVMgMyOr5Rfrj8fLUtVvz3UcAcKSJ-OoeG9015coNxGDyNVikUL3TrO27jZG7AFjk7BdVPvhxnqmqyqpUJrePrcKuG7kOOitIGET6Jp8KMzJUwGBjog3IKVMVAvc2baa-HwFHTjPsZE0uloFd3sdvVD9pzukPgCFcf7w8QVpCVT44pXbU-hLNMPmm61g6nvGKGwnDH56rytdZrzZQrGkHuspg4-a8zCApWvC-fYZk0dT6E1H9XPzyFdbzGKvdQUvyjLmxm3eNr-ijIXEGVgAhiItVRM8VrISr5ZvcwUE6dVa4H8iPpru-_EEW4TKdgZlbk_T6yXnxmn6Rl8G46OMvXXXx0iYzZsvA7V_Gwn8R1J5QCCjGpFbtx4kJpegvfmMW1kYsOHBZNxTLNYliBApEkUswo3mI_5Y3oCwSFXCS85F7jvRKPm65a1BFkP-BV85GxwL-tYfYp5xnj52YmhW-WoYzwY5PPUuzGSBArRFs_VsHZ9E-9ENAiisF-bSm3T92y00jXxYh-gAXOy3mJPpQAK-T5g6Ni-1kZW3L2Yaa4nZfm8aTvVa4dBd-yBQ2-iAkb5U_aM6XTrJsMNDRQqR7HwSMhMhKyNTmvIU1TDzvEpMHSx7JltotwGx0aF0_zrLMMgvXtXCSigykFYemKret_PjigfQzlsdxsOt89uDIlWj2KsKj1yMZW0L89ckbrEM9FPoqOF6RkFtbFXq7_FApUOlR06v3e_FmRe-Pi8zifBnyhthTTxSyb9OPWz7XVfBNIwg-rlSUKp-qFTBQ5_Q-TH3zNRt9JVMlpP_ag1w.50gH74n4FhUXWRm1u15V3w',
    },
  } as unknown as MicrosoftAccount;

  let client: MicrosoftAPIClient;
  beforeEach(() => {
    client = new MicrosoftAPIClient(account);
  });

  it('should get user information', async () => {
    const user = await client.getUser();

    expect(user.Id).toBe('94001157');
    expect(user.CustomerId).toBe('719556');
    expect(user.Name.FirstName).toBe('Amit');
    expect(user.Name.LastName).toBe('Moryossef');

    expect(user.ContactInfo.Email).toBe('amitmoryossef@gmail.com');
    expect(user.ContactInfo.Id).toBe('94001301');
    expect(user.ContactInfo.Phone1).toBe('+972543333207');
  });

  it('should get customer information', async () => {
    const customer = await client.getCustomer('719556');
    expect(customer.Name).toBe('eComIQ');
  });

  it('should get user accounts info', async () => {
    const accountsInfo = await client.getAccountsInfo();
    expect(accountsInfo.length).toBeGreaterThan(0);

    const account = accountsInfo.find(a => a.Id === '141185809');
    expect(account).toBeTruthy();

    expect(account!.Name).toBe('Power My Analytics');
    expect(account!.AccountLifeCycleStatus).toBe('Active');
  });

  it('should fail getting accounts info with authorization error', async () => {
    const badClient = new MicrosoftAPIClient({token: {access_token: ''}} as any);
    await expect(badClient.getAccountsInfo()).rejects.toThrow(new httpErrors.Unauthorized());
  });

  it('should get account info', async () => {
    const account = await client.getAccount('141185809');
    expect(account.Name).toEqual('Power My Analytics');
    expect(account.TimeZone).toEqual('EasternTimeUSCanada');
    expect(account.AutoTagType).toEqual('Inactive');
  });

  it('should get empty summary auction insight data', async () => {
    const start = new Date('2020-01-01');
    const end = new Date('2022-01-01');
    const data = await client.getAuctionInsightData('141185809', start, end);
    expect(data).toEqual({Entries: null, Segments: null, UsedImpressions: 0, UsedKeywords: 0});
  });

  it('should get summary auction insight data', async () => {
    const start = new Date('2000-01-01');
    const end = new Date('2022-01-01');
    const data = await client.getAuctionInsightData('23366', start, end);
    expect(data.Entries?.AuctionInsightEntry.length).toBeGreaterThan(0);
    expect(data.Segments).toBeNull();
    expect(data.Entries?.AuctionInsightEntry[0].DisplayDomain).toBeDefined();
  });

  it('should get daily auction insight data', async () => {
    const start = new Date('2022-01-01');
    const end = new Date('2022-01-02');
    const data = await client.getAuctionInsightData('23366', start, end, ['TimePeriod']);

    expect(data.Segments).not.toBeNull();
    expect(data.Entries?.AuctionInsightEntry.length).toBeGreaterThan(0);
  });
});
