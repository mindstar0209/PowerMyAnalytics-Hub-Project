import {accountsService} from '../../../../../../functions/src/services';
import {ProviderAccountDocument} from '../account.document';
import {Auth} from './base.auth';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';

export function testAuthAccountOnline(context: { auth: Auth, accountId: string } & Dictionary) {
  it('Should get account from account ID', async () => {
    const accountSnapshot = await accountsService.accountRef(context.accountId).get();
    context.account = await context.auth.getAccount(accountSnapshot);
  });
}


export function testAuthOnline(context: { auth: Auth, accountId: string } & Dictionary) {
  testAuthAccountOnline(context);

  describe('Get Provider Account', () => {
    let profile: Omit<ProviderAccountDocument, 'token' | 'type' | 'organizations'>;
    it('Should get profile from token', async () => {
      expect(context.account).toBeDefined();
      profile = await context.auth.account(context.account.token);
    });

    it('Profile should contain id', () => {
      expect(profile).toBeDefined();
      const id = profile.id;
      expect(['string', 'number'].indexOf(typeof id) > -1).toBeTruthy();
      expect(id).toBeTruthy();
    });

    it('Profile should contain none-empty name', () => {
      expect(profile).toBeDefined();
      expect(profile.name).toBeTruthy();
    });

    it('Profile should contain email', () => {
      expect(profile).toBeDefined();
      expect('email' in profile).toBeTruthy();
    });

    it('Profile should contain photoURL', () => {
      expect(profile).toBeDefined();
      expect('photoURL' in profile).toBeTruthy();
    });

    it('ID method should return a none-empty string', () => {
      expect(profile).toBeDefined();
      const id = accountsService.id(profile as ProviderAccountDocument);
      expect(['string', 'number'].indexOf(typeof id) > -1).toBeTruthy();
      expect(id).toBeTruthy();
    });
  });
}
