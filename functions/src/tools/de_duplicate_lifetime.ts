import {ConnectorsList} from '../connectors';
import {sql} from '../services/sql-database/sql-database.service';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';


async function main() {
  const queries: Dictionary<string> = {};

  for (const connector of ConnectorsList.slice(0, 28)) {
    console.log(connector.type);
    if (['amazonmws', 'mailchimp', 'facebook_ads', 'facebook_pages', 'hubspot'].indexOf(connector.type) > -1) {
      console.log('Skipping', connector.type);
      continue;
    }
    for (const [type, value] of Object.entries(connector.lifetimeReporting)) {
      if (connector.noOverride.has(type)) {
        console.log('Skipping', type, 'no override');
        continue;
      }

      const table = connector.type + '_' + type;

      const keys = value[1].concat(([connector.configMainKey, connector.configSecondaryKey] as string[]).filter(Boolean));

      queries[table] = `DELETE a FROM ${table} a
        INNER JOIN ${table} b ON ${keys.map(v => `a.${v} = b.${v}`).join(' AND ')}
        WHERE DATE_FORMAT(a.${connector.dateColumn},'%m/%d/%Y') = DATE_FORMAT(b.${connector.dateColumn},'%m/%d/%Y')
        AND a.dataFreshness < b.dataFreshness`;
    }
  }

  await Promise.all(Object.entries(queries).map(async ([table, query]) => {
    const res = await sql.query(query);
    console.log(table, (res as any).affectedRows);
  }));
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });


// INSERT INTO table_name(c1)
// VALUES(c1)
// ON DUPLICATE KEY UPDATE c1 = VALUES(c1) + 1;
