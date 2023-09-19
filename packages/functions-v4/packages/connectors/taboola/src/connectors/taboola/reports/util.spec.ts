import {TaboolaAccount} from '../../../taboola.account';
import {getAdAccounts, reportQueries, validateADAccountExist} from './util';

describe('Report utils', () => {
  const account = {accounts: {USD: '123456', ILS: '7890'}} as unknown as TaboolaAccount;

  it('should get correct reportQueries', () => {
    const result = reportQueries(account as any);

    expect(result).toEqual([{account_id: '123456'}, {account_id: '7890'}]);
  });

  it('empty account should get empty reportQueries', () => {
    const request = reportQueries({
      id: '123456',
      accounts: {},
    } as any);

    expect(request).toEqual([]);
  });

  it('should validate ad account', () => {
    expect(() => validateADAccountExist({USD: '123456', ILS: '7890'}, '7890')).not.toThrow('Ad account not found');
  });

  it('should throw exception', () => {
    expect(() => validateADAccountExist({USD: '123456', ILS: '7890'}, '321')).toThrow('Ad account not found');
  });

  it('should get adAccounts', () => {
    const res = getAdAccounts({USD: '1,2', ILS: '2,3'});

    expect(res.length).toEqual(4);
    expect(res).toEqual([
      {id: '1', currency: 'USD'},
      {id: '2', currency: 'USD'},
      {id: '2', currency: 'ILS'},
      {id: '3', currency: 'ILS'},
    ]);
  });

  it('should get empty adAccounts', () => {
    const res = getAdAccounts({});

    expect(res).toEqual([]);
  });
});
