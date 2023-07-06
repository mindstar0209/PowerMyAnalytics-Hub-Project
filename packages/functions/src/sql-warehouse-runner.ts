import {organizationsService} from './services';
import {OrganizationDocument, OrganizationDocumentSQLDatabase} from '@pma/shared/types/organization';
import {SQLDatabaseService} from './services/sql-database/sql-database.service';

// enter your sql command here
let sql: string; // 'SELECT * FROM `shopify_line_items` LIMIT 10';

async function main() {
  if (sql) {
    const organizationsSnapshots = await organizationsService.getOrgsWithSqlWarehouse();

    for (const org of organizationsSnapshots) {
      try {
        const organization = (await org.data()) as OrganizationDocument;
        const orgSql = await SQLDatabaseService.fromOrganizationSQL(
          organization.sqlDatabase as OrganizationDocumentSQLDatabase,
          org.id
        );
        console.log('Updating organization:', org.id);
        const result = await orgSql.query(sql);
        console.log('Result', result);
      } catch (e) {
        console.log(e);
      }
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
