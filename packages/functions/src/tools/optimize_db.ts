import {sql} from '../services/sql-database/sql-database.service';


async function main() {
  const queries: string[] = [];
  const rows: any[] = await sql.query('SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = \'pma\' AND TABLE_ROWS > 0 AND DATA_LENGTH > 1667891200 ORDER BY (DATA_LENGTH + INDEX_LENGTH)');
  for (const row of rows) {
    const table = row.TABLE_NAME;
    console.log(table, row.TABLE_ROWS);
    // await sql.query(`OPTIMIZE TABLE ${table}`);
    queries.push(`OPTIMIZE TABLE ${table}`);
  }

  await Promise.all(queries.map(q => sql.query(q)));
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
