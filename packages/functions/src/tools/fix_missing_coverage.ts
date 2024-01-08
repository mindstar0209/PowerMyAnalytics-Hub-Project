import {sql} from '../services';
import {DataConnector} from '../connectors/base/base.connector';
import {ProviderAccountDocument} from '../connectors/base/account.document';
import {dayTime, toShortISO} from '../../../shared/utils/date/date';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
import {DateRange} from '../../../shared/interfaces/date-range';

// Get all dates between two dates
function getDaysArray(s: Date, e: Date) {
  const a = [];
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    a.push(toShortISO(new Date(d)));
  }
  return a;
}

const startDate = new Date();
startDate.setFullYear(startDate.getFullYear() - 1);

const endDate = new Date();
endDate.setDate(endDate.getDate() - 5);

const ALL_DATES = new Set(getDaysArray(startDate, endDate));

async function getAccountNonCoverage(connector: DataConnector, accounts: ProviderAccountDocument[]) {
  const ids = '"' + accounts.map(a => connector.provider.id(a)).join('", "') + '"';
  const query = `
  SELECT refId, subType, query, GROUP_CONCAT(CONCAT(start, "/", end)) as dates
  FROM \`pma-meta\`.jobs
  WHERE refId IN (${ids}) AND (type = '${connector.type}' OR type = 'connectors-${connector.type.replace(
    /_/g,
    '-'
  )}-scheduler') AND finishDate IS NOT NULL AND subType NOT IN ('report', 'config', 'coverage')
  GROUP BY refId, subType, query`;

  const rows = await sql.query(query);

  // refId -> subType -> query
  const queries: Dictionary<Dictionary<Dictionary<Set<string>>>> = {};

  for (const row of rows) {
    if (!(row.refId in queries)) {
      queries[row.refId] = {};
    }
    if (!(row.subType in queries[row.refId])) {
      queries[row.refId][row.subType] = {};
    }
    if (!(row.query in queries[row.refId][row.subType])) {
      queries[row.refId][row.subType][row.query] = new Set(ALL_DATES);
    }
    for (const dates of row.dates.split(',')) {
      const ds = dates.split('/').map((d: string) => new Date(d));
      for (const date of getDaysArray(ds[0], ds[1])) {
        queries[row.refId][row.subType][row.query].delete(date);
      }
    }
  }

  return queries;
}

function getLastRange(dates: Set<string>): DateRange<string> {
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

export async function getMissingCoverageTasks(connector: DataConnector, accounts: ProviderAccountDocument[]) {
  const tasks = [];

  const allNonCoverage = await getAccountNonCoverage(connector, accounts);

  for (const account of accounts) {
    const nonCoverage = allNonCoverage[connector.provider.id(account)];

    const queries = connector.queries(account);
    for (const key of Object.keys(queries)) {
      if (
        !nonCoverage ||
        !(key in nonCoverage) ||
        key in connector.lifetimeReporting ||
        key in connector.overrideQueryDays ||
        connector.dontFetch.has(key) ||
        connector.dateRangeInvariant.has(key)
      ) {
        continue;
      }
      for (const query of queries[key] as any[]) {
        const nc = nonCoverage[key][JSON.stringify(query)];
        if (nc && nc.size > 0) {
          const dateRange = getLastRange(nc);
          tasks.push(connector.getSingleTask(account, dateRange, key, query));
        }
      }
    }
  }

  console.log('tasks', tasks.length);
  return tasks;
}

// async function main() {
//   const organizations = new Set(await organizationsService.listActiveIds());
//
//   for (const connector of ConnectorsList.filter(c => c.type === 'bing')) {
//     const accounts = await accountsService.listActiveByProvider(connector.provider.type, organizations);
//
//     const tasks = await getMissingCoverageTasks(connector, accounts);
//     await tasker.create(tasks, true);
//   }
//
// }
//
// main()
//   .then(() => process.exit(0))
//   .catch((e) => {
//     console.error(e);
//     process.exit(1);
//   });
