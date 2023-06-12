import {organizationsService} from './services';
import {OrganizationDocument} from '@pma/shared/types/organization';
import {SQLDatabaseService} from './services/sql-database/sql-database.service';

// enter your sql command here
const sql = 'SELECT * FROM `shopify_line_items` LIMIT 10';

async function main() {
  const organizationSnapshot = await organizationsService.getOrgsWithSqlWarehouse();

  for (const doc of organizationSnapshot) {
    try {
      const organization = (await doc.data()) as OrganizationDocument;
      const orgSql = await SQLDatabaseService.fromOrganizationSQL(organization.sqlDatabase as any, doc.id);
      console.log('Organization id', doc.id);
      const result = await orgSql.query(sql);
      console.log('result', result);
    } catch (e) {
      console.log(e);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
