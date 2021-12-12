import {flatArrayList} from '../utils/flat-array/flat-array';
import {DatabaseService} from '../../../functions-v4/packages/database/src/sql-database.service';
import {ConnectorsList} from '../connectors';
import {accountsService, organizationsService, sql} from '../services';


async function main() {
  const organizations = new Set(await organizationsService.listActiveIds());

  for (const connector of ConnectorsList.slice(3, 5)) {
    const accounts = await accountsService.listActiveByProvider(connector.provider.type, organizations);

    const queries = accounts.map(a => connector.queries(a));

    for (const key of Object.keys(queries[0])) {
      const qs = flatArrayList(queries.map((q: any) => q[key] || []));
      const table = connector.type + '_' + key;

      const where = DatabaseService.buildWhereFromKeys(qs, 'a');

      const query = `DELETE \`a\` FROM \`${table}\` a WHERE NOT (${where})`;
      const res = await sql.query(query);

      console.log(table, res);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
