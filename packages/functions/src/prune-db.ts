import {sql} from './services/sql-database/sql-database.service';
import {monthTime, toShortISO} from '../../shared/utils/date/date';
import {ConnectorsList} from './connectors';

const skipTables = new Set([
  // Already done
  'adroll_ads',
  'adroll_advertisables', // ALTER TABLE adroll_advertisables DROP `influencedRevenue`
  'adroll_campaigns', // ALTER TABLE adroll_campaigns DROP `influencedRevenue`
  'facebook_ads_ads',

  'amazon_asins',

  // Skip for now
  'facebook_ads_creatives',
  'bing_adextension'
]);

ConnectorsList.forEach(c => {
  c.dontFetch.forEach(t => skipTables.add(c.type + '_' + t));
});


const dateThreshold = toShortISO(new Date(Date.now() - monthTime));

async function main() {
  //  table_name NOT LIKE 'amazon_%' AND
  const tablesRows = await sql.query(`SELECT table_name FROM information_schema.tables WHERE table_name LIKE 'woocommerce_or%' AND table_name NOT LIKE 'amazon_%' AND table_type = 'base table' AND table_schema='${sql.database}'`);

  console.log(tablesRows);

  // const tableNames = tablesRows.map(row => row.table_name);
  // console.log("ANALYZE TABLE " + tableNames.join(", "));

  for (const row of tablesRows) {
    const table = row.table_name;
    // if (skipTables.has(table)) {
    //   continue;
    // }

    const columnsRows = await sql.query(`SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '${table}' AND TABLE_SCHEMA = '${sql.database}' AND COLUMN_NAME != 'id'`, undefined);
    const columns: string[] = columnsRows.map(r => r.COLUMN_NAME).sort();

    // For speedup, instead of querying by dataFreshness, id is used as proxy
    const firstIdQuery = `SELECT id FROM ${table} WHERE dataFreshness > '${dateThreshold}' ORDER BY \`id\` ASC LIMIT 1`;
    const firstId = (await sql.query(firstIdQuery, undefined, false))[0].id;
    // const firstId = 147488535;

    console.log(firstId);

    const zeroColumns: string[] = [];
    let counter = 0;
    for (const c of columns) {
      if (c === 'action_attribution_windows') {
        continue;
      }

      // if(c !== "child_attachments" && c !== "story_video_link") { // TODO Fix problem with these columns
      //   continue;
      // }

      process.stdout.write('Running ' + c + '... ' + (counter++) + '/' + columns.length + ' ');


      const query = `SELECT 1 FROM ${table} WHERE \`id\` > ${firstId} AND \`${c}\` IS NOT NULL ORDER BY id DESC LIMIT 1`;
      const rows = await sql.query(query, undefined, false);
      if (rows.length === 0) {
        process.stdout.write(' x ');
        zeroColumns.push(c);
      }
      console.log('Done');
    }

    if (zeroColumns.length === 0) {
      console.log(`Table '${table}' has all columns used!`);
    } else {
      console.log(`ALTER TABLE ${table} ${zeroColumns.map(c => `DROP \`${c}\``).join(', ')}`);
    }


    // console.log('\n\n\n\n\n');
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
