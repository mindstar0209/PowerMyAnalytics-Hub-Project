import {GoogleAccount} from '../../../google.account';
import * as httpErrors from 'http-errors';

export function verifySite(account: GoogleAccount, config: any) {
  if (!account.searchConsoleSites) {
    throw new httpErrors.BadRequest('Account has no Google Search Console Sites');
  }

  const site = account.searchConsoleSites.find(a => a === config.siteUrl);
  if (!site) {
    throw new httpErrors.BadRequest('Site not found');
  }
}
