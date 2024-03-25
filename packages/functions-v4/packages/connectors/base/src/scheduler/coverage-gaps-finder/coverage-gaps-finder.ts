import {dayTime, toShortISO} from "@pma/shared/utils/date/date";
import {Dictionary} from "@pma/shared/interfaces/dictionary.interface";
import {DateRange} from "@pma/shared/interfaces/date-range";
import {accountsService, sql} from '@pma-functions/core/src/services';
import {ProviderAccountDocument} from "../../account.document";

// Get all dates between two dates
export function getDaysArray(s: Date, e: Date) {
  const a = [];
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    a.push(toShortISO(new Date(d)));
  }
  return a;
}

// Coverage gaps finder search window
const startDate = new Date();
startDate.setFullYear(startDate.getFullYear() - 1);

const endDate = new Date();
endDate.setDate(endDate.getDate() - 5);

const ALL_DATES = new Set(getDaysArray(startDate, endDate));

function queryLoggedJobs(connectorType: string, accounts: ProviderAccountDocument[]) {
  const ids = '"' + accounts.map(a => accountsService.id(a)).join('", "') + '"';
  const query = `
  SELECT refId, subType, query, start, end
  FROM \`pma-meta\`.jobs
  WHERE refId IN (${ids}) 
  AND (type = '${connectorType}' OR type = 'connectors-${connectorType.replace(/_/g,'-')}-scheduler')
  AND start >= '${toShortISO(startDate)}'
  AND finishDate IS NOT NULL 
  AND subType NOT IN ('report', 'config', 'coverage')`;

  return sql.streamQuery(query);
}

export async function getAccountNonCoverage(connectorType: string, accounts: ProviderAccountDocument[]) {
  const rows = queryLoggedJobs(connectorType, accounts);

  // refId -> subType -> query
  const queries: Dictionary<Dictionary<Dictionary<Set<string>>>> = {};

  for await (const row of rows) {
    if (!(row.refId in queries)) {
      queries[row.refId] = {};
    }
    if (!(row.subType in queries[row.refId])) {
      queries[row.refId][row.subType] = {};
    }
    if (!(row.query in queries[row.refId][row.subType])) {
      queries[row.refId][row.subType][row.query] = new Set(ALL_DATES);
    }

    for (const date of getDaysArray(new Date(row.start), new Date(row.end))) {
      queries[row.refId][row.subType][row.query].delete(date);
    }
  }

  return queries;
}

export function getLastRange(dates: Set<string>): DateRange<string> {
  const arr = [...dates]
    .sort()
    .reverse()
    .slice(0, 30 + 1); // Max 31 days
  let i;
  for (i = 1; i < arr.length; i++) {
    if (new Date(arr[i - 1]).getTime() - new Date(arr[i]).getTime() > dayTime * 1.5) {
      break;
    }
  }
  return {
    start: arr[i - 1],
    end: arr[0],
  };
}
