import {TaboolaAccount} from '../../../taboola.account';
import {accountsByCurrencyDictionary, extractAccounts, taboolaDefaultQueries, validateADAccountExist} from './util';

describe('Report utils', () => {
  const account = {accounts: {USD: '123456', ILS: '7890,652'}} as unknown as TaboolaAccount;

  it('should get correct taboolaDefaultQueries', () => {
    const result = taboolaDefaultQueries(account);

    expect(result).toEqual([{account_id: '123456'}, {account_id: '7890'}, {account_id: '652'}]);
  });

  it('empty account should get empty taboolaDefaultQueries', () => {
    const request = taboolaDefaultQueries({...account, accounts: {}});

    expect(request).toEqual([]);
  });

  it('should validate ad account', () => {
    expect(() => validateADAccountExist(account, '7890')).not.toThrow('Ad account not found');
  });

  it('should throw exception', () => {
    expect(() => validateADAccountExist(account, '321')).toThrow('Ad account not found');
  });

  it('should extract sub-accounts', () => {
    const res = extractAccounts(account);

    expect(res.length).toEqual(3);
    expect(res).toEqual([
      {id: '123456', currency: 'USD'},
      {id: '7890', currency: 'ILS'},
      {id: '652', currency: 'ILS'},
    ]);
  });

  it('should get empty adAccounts', () => {
    const res = extractAccounts({...account, accounts: {}});

    expect(res).toEqual([]);
  });

  it('should currency dictionary from accounts', () => {
    const res = accountsByCurrencyDictionary([
      {
        account_id: 123456,
        currency: 'USD',
      },
      {
        account_id: 7890,
        currency: 'ILS',
      },
      {
        account_id: 652,
        currency: 'ILS',
      },
    ]);

    expect(res).toEqual(account.accounts);
  });

  it('should get empty currency dictionary', () => {
    const res = accountsByCurrencyDictionary([]);

    expect(res).toEqual({});
  });
});
