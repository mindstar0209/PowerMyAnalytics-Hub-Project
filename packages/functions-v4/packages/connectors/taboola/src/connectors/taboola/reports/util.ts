import {TaboolaAccount} from '../../../taboola.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import fs from 'fs';
import path from 'path';

export function taboolaDefaultQueries(account: TaboolaAccount): Dictionary[] {
  const subAccounts = extractAccounts(account);

  return subAccounts.map(a => ({account_id: a.id}));
}

// extract accounts from the currency -> accounts dictionary
export function extractAccounts(account: TaboolaAccount): Dictionary[] {
  const result: {id: string; currency: string}[] = [];
  const subAccounts = account.accounts;

  for (const currency in subAccounts) {
    subAccounts[currency].split(',').forEach(value => {
      result.push({id: value, currency: currency});
    });
  }

  return result;
}

export function validateADAccountExist(account: TaboolaAccount, account_id: string) {
  if (!extractAccounts(account).find(account => account.id === account_id)) {
    throw new UnrecoverableError('Ad account not found');
  }
}

export function extractDataFromFile(pathToFile: string) {
  return JSON.parse(String(fs.readFileSync(path.join(__dirname, pathToFile))));
}
