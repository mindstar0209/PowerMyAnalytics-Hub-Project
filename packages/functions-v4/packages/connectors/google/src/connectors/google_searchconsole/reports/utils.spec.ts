import {GoogleAccount} from '../../../google.account';
import {verifySite} from './utils';

describe('GoogleSearchConsoleUtils', () => {
  it('should error when no sub accounts', async () => {
    const account = {id: '123456'} as unknown as GoogleAccount;
    const config = {siteUrl: 'https://www.practicalecommerce.com'};

    expect(() => {
      verifySite(account, config);
    }).toThrow('Account has no Google Search Console Sites');
  });

  it('should error when sub account not found (searchConsoleSite)', async () => {
    const account = {
      id: '123456',
      searchConsoleSites: ['https://www.practicalecommerce.com'],
    } as unknown as GoogleAccount;
    const config = {siteUrl: 'https://www.pma.com'};

    expect(() => {
      verifySite(account, config);
    }).toThrow('Site not found');
  });

  it('should pass when sub account found (searchConsoleSite)', async () => {
    const account = {
      id: '123456',
      searchConsoleSites: ['https://www.practicalecommerce.com'],
    } as unknown as GoogleAccount;
    const config = {siteUrl: 'https://www.practicalecommerce.com'};

    expect(() => {
      verifySite(account, config);
    }).not.toThrow();
  });
});
