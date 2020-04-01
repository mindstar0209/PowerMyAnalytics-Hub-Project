import {sql} from './services/sql-database/sql-database.service';
import {monthTime, toShortISO} from '../../shared/utils/date/date';

const skipTables = new Set([
  // dontFetch tables
  'adroll_domain',

  'facebook_ads_insights_age_gender',
  'facebook_ads_insights_country',
  'facebook_ads_insights_dma',
  'facebook_ads_insights_impression_device',
  'facebook_ads_insights_age_gender',
  'facebook_ads_insights_region',

  // Already done
  'adroll_ads',
  'adroll_advertisables', // ALTER TABLE adroll_advertisables DROP `influencedRevenue`
  'adroll_campaigns', // ALTER TABLE adroll_campaigns DROP `influencedRevenue`
  'facebook_ads_ads',

  // Skip for now
  'facebook_ads_creatives',
  'bing_adextension'
]);

const dateThreshold = toShortISO(new Date(Date.now() - monthTime * 2));

async function main() {
  const tablesRows = await sql.query(`SELECT table_name FROM information_schema.tables WHERE table_name NOT LIKE 'amazon_%' AND table_type = 'base table' AND table_schema='${sql.database}'`);


  for (const row of tablesRows) {
    const table = row.table_name;
    if (skipTables.has(table)) {
      continue;
    }
    console.log('Table', table);

    const columnsRows = await sql.query(`SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '${table}' AND TABLE_SCHEMA = '${sql.database}' AND COLUMN_NAME != 'id'`, undefined, false);
    const columns: string[] = columnsRows.map(r => r.COLUMN_NAME);

    const zeroColumns: string[] = [];
    for(const c of columns) {
      // if(c !== "child_attachments" && c !== "story_video_link") { // TODO Fix problem with these columns
      //   continue;
      // }

      process.stdout.write("Running " + c + "... ");

      const query = `SELECT 1 FROM ${table} WHERE \`${c}\` IS NOT NULL AND dataFreshness > '${dateThreshold}' LIMIT 1`;
      const rows = await sql.query(query, undefined, false);
      if(rows.length === 0) {
        zeroColumns.push(c);
      }
      console.log("Done");
    }

    if (zeroColumns.length === 0) {
      console.log(`Table '${table}' has all columns used!`);
    } else {
      console.log(`ALTER TABLE ${table} ${zeroColumns.map(c => `DROP \`${c}\``).join(', ')}`)
    }


    console.log('\n\n\n\n\n');
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });
