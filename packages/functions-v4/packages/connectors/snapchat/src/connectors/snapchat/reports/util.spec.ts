import {validateAdAccount} from './util';
import {SnapchatAccount} from '../../../snapchat.account';

describe('Report utils', () => {
  const account = {id: '123456', adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  it('should get correct adAccount', () => {
    const result = validateAdAccount(account, '123456');

    expect(result).toEqual({id: '123456'});
  });

  it('should throw error when no adAccounts', () => {
    expect(() => validateAdAccount({...account, adAccounts: []}, '123456')).toThrow('Ad account not found');
  });

  it('should throw error when adAccount not found', () => {
    expect(() => validateAdAccount(account, '777')).toThrow('Ad account not found');
  });
});
