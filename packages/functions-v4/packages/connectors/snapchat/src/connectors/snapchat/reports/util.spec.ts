import {validateAndGetADAccount} from './util';
import {SnapchatAccount} from '../../../snapchat.account';

describe('Report utils', () => {
  const account = {id: '123456', adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  it('should get correct adAccount', () => {
    const result = validateAndGetADAccount(account, '123456');

    expect(result).toEqual({id: '123456'});
  });

  it('should throw error when no adAccounts', () => {
    expect(() => validateAndGetADAccount({...account, adAccounts: []}, '123456')).toThrow('Ad account not found');
  });

  it('should throw error when no adAccount not found', () => {
    expect(() => validateAndGetADAccount(account, '777')).toThrow('Ad account not found');
  });
});
