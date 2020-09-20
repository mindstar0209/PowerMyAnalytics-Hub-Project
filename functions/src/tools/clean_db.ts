import {AccountsService} from '../services/accounts.service';
import {OrganizationsService} from '../services/organizations/organizations.service';
import {ProviderAccountDocument} from '../connectors/base/account.document';
import {flatArrayList} from '../utils/flat-array/flat-array';
import {sql, SQLDatabaseService} from '../services/sql-database/sql-database.service';
import {ConnectorsList} from '../connectors';


async function main() {
  const organizations = new Set(await OrganizationsService.listActive());

  const sqlQueries: string[] = [];
  for (const connector of ConnectorsList.filter(c => c.type === 'adroll')) {
    let accounts: ProviderAccountDocument[] = await AccountsService.listByProvider(connector.provider.type) as ProviderAccountDocument[];
    console.log('total accounts', accounts.length);

    // Filter out accounts that have no usage
    accounts = accounts.filter(a => a.usage && Object.keys(a.usage).length > 0);

    // Filter out accounts not belonging to any active organization
    accounts = accounts.filter(a => a.organizations && a.organizations.length > 0
      && a.organizations.map(org => org.id).some(id => organizations.has(id)));

    accounts = accounts.filter(account => !account.token.invalid);
    console.log('active accounts', accounts.length);

    const queries = await Promise.all(accounts.map(a => connector.queries(a)));

    for (const key of Object.keys(queries[0])) {
      const qs = flatArrayList(queries.map((q: any) => q[key]));
      const table = connector.type + '_' + key;
      console.log(table);
      const where = SQLDatabaseService.buildWhereFromKeys(qs, 'a');

      const query = `DELETE \`a\` FROM \`${table}\` a WHERE NOT (${where})`;
      sqlQueries.push(query);
    }
  }
  await Promise.all(sqlQueries.map(query => sql.query(query)))
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });
