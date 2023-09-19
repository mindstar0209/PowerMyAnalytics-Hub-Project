import {TaboolaAccount} from '../../../taboola.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';

export function reportQueries(account: TaboolaAccount): Dictionary[] {
  const adAccounts = getAdAccounts(account.accounts ?? {});

  return adAccounts.map(a => ({account_id: a.id}));
}

export function getAdAccounts(data: Dictionary<string>): Dictionary[] {
  const result: {id: string; currency: string}[] = [];
  for (const currency in data) {
    data[currency].split(',').forEach(value => {
      result.push({id: value, currency: currency});
    });
  }

  return result;
}

export function validateADAccountExist(data: Dictionary<string>, account_id: string) {
  if (
    !getAdAccounts(data)
      .flatMap(account => account.id)
      .includes(account_id)
  ) {
    throw new UnrecoverableError('Ad account not found');
  }
}
