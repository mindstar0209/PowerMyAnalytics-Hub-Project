import {ConnectorsList} from '../connectors';
import {sql} from '../services/sql-database/sql-database.service';


async function main() {
  for (const connector of ConnectorsList) {
    for (const [type, value] of Object.entries(connector.lifetimeReporting)) {
      if (!connector.noOverride.has(type) &&
        connector.type !== 'amazonmws' // doesn't have a real key
        // connector.type !== 'mailchimp' // campaigns has too many "duplicates"... --- SELECT a.id, b.id, a.day, b.day, a.dataFreshness, b.dataFreshness, a.clicks_clicks_total, b.clicks_clicks_total as c FROM mailchimp_campaigns a INNER JOIN mailchimp_campaigns b ON a.campaign_id = b.campaign_id AND a.day = b.day AND a.dataFreshness < b.dataFreshness LIMIT 10
      ) {
        const table = connector.type + '_' + type;

        const keys = value[1].concat(([connector.configMainKey, connector.configSecondaryKey] as string[]).filter(Boolean))

        const query = `DELETE a FROM ${table} a
        INNER JOIN ${table} b ON ${keys.map(v => `a.${v} = b.${v}`).join(' AND ')} AND a.${connector.dateColumn} = b.${connector.dateColumn} AND a.dataFreshness < b.dataFreshness`;

        const res = await sql.query(query);

        console.log(table, (res as any).affectedRows);
      }
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });


// INSERT INTO table_name(c1)
// VALUES(c1)
// ON DUPLICATE KEY UPDATE c1 = VALUES(c1) + 1;
