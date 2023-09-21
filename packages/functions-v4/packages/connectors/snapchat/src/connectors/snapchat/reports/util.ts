import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';
import moment from 'moment-timezone';
import fs from 'fs';
import path from 'path';
import {SnapchatAccount, SnapchatSubAccount} from '../../../snapchat.account';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';

export function snapchatDefaultQueries(account: SnapchatAccount) {
  const adAccounts = account.adAccounts ?? [];

  return adAccounts.map(a => ({ad_account: a.id}));
}
export function validateAndGetADAccount(account: SnapchatAccount, ad_account: string): SnapchatSubAccount {
  const adAccount = (account.adAccounts ?? []).find(a => a.id === ad_account);
  if (!adAccount) {
    throw new UnrecoverableError('Ad account not found');
  }

  return adAccount;
}

export function extractAttributionWindow(attribution_windows: string | undefined) {
  const windows: Dictionary = {};
  if (attribution_windows) {
    const windowsArray = attribution_windows.split(',');
    windows.swipe_up_attribution_window = windowsArray[0];
    windows.view_attribution_window = windowsArray[1];
  }

  return windows;
}

export function formatDateRange(timezone: string, dateRange: DateRange<Date>) {
  const start = moment.tz(dateRange.start.toISOString().substring(0, 10), timezone).format();
  const end = moment.tz(dateRange.end.toISOString().substring(0, 10), timezone).format();

  return {start, end};
}

export function extractDataFromFile(pathToFile: string) {
  return JSON.parse(String(fs.readFileSync(path.join(__dirname, pathToFile))));
}
