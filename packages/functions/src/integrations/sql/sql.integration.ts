import {InitialTask, Task, TaskManager} from '../../background/tasker/tasker';
import {admin} from '../../firebase';
import mysqldump from 'mysqldump';
import {DatabaseServiceConfig} from '../../config/sql-database';
import {OrganizationDocument} from '../../../../shared/types/organization';
import {SQLDatabaseService} from '../../services/sql-database/sql-database.service';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {organizationsService, sql} from '../../services';

export class SQLIntegration implements TaskManager {
  type = 'sql_integration';

  asyncPrefix = 'zzzz';

  handleError = (() => {
    const errorHandlers: any = [];
    const handleDup = async (e: any, con: any, sql: any, tableName: string) => {
      if (e.message.includes('Duplicate entry')) {
        const alter = sql.replace(/ALTER TABLE\s+`([^`]+)`/, `ALTER TABLE \`temp_new_${tableName}\``);
        const command = `START TRANSACTION; CREATE TABLE \`temp_new_${tableName}\` LIKE \`${tableName}\`;
        ${alter}
        INSERT IGNORE INTO \`temp_new_${tableName}\` SELECT * FROM \`${tableName}\`;
        RENAME TABLE \`${tableName}\` TO \`temp_old_${tableName}\`, \`temp_new_${tableName}\` TO \`${tableName}\`; 
        DROP TABLE \`temp_old_${tableName}\`;
        COMMIT;      
`;

        console.log(command);
        await con.query(command);
      }
    };
    errorHandlers.push(handleDup);
    return async (e: any, con: any, sql: any, tableName: string) => {
      for (const handler of errorHandlers) {
        await handler(e, con, sql, tableName);
      }
    };
  })();

  canRun(task: Task, management: any) {
    return true;
  }

  localPreRun(task: Task, management: any, exists: boolean) {
    return;
  }

  async preRun(task: Task, managerRef: admin.database.Reference) {
    return;
  }

  async run(task: Task): Promise<Task[]> {
    const organization = (await organizationsService.organizationRef(task.refId).get()).data() as OrganizationDocument;
    if (!organization.sqlDatabase) {
      throw new Error('Organization does not have an SQL database connection');
    }

    const orgSql = await SQLDatabaseService.fromOrganizationSQL(organization.sqlDatabase, task.refId);

    switch (task.subType) {
      case 'sync_schema':
        const ourSchema = await mysqldump({
          connection: DatabaseServiceConfig,
          dump: {schema: {}, data: false, trigger: {}},
        });

        type command = {table: string; sql: string};
        const rollingSQL: command[] = []; // Create table if not exists for all of our tables

        if (ourSchema.dump.schema) {
          rollingSQL.push({table: '', sql: ourSchema.dump.schema});
        }

        // Add and remove indexes
        const indexSql =
          "SELECT TABLE_SCHEMA, TABLE_NAME, INDEX_NAME, GROUP_CONCAT(COLUMN_NAME ORDER BY COLUMN_NAME ASC) COLUMNS, INDEX_TYPE, NON_UNIQUE FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = 'CONNECTION_SCHEMA' AND INDEX_NAME != 'PRIMARY' GROUP BY TABLE_NAME, INDEX_NAME";
        const [ourIndexes, theirIndexes] = await Promise.all([
          await sql.query(indexSql.replace('CONNECTION_SCHEMA', sql.config.database)),
          await orgSql.query(indexSql.replace('CONNECTION_SCHEMA', orgSql.config.database)),
        ]);
        const addIndexes = this.indexDiff(theirIndexes, ourIndexes); // What indexes we have and they don't

        // Get their columns, to know what to add, what to modify
        const columnsSql = `SELECT TABLE_NAME, COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = '${orgSql.config.database}'`;
        const theirColumns = await orgSql.query(columnsSql);
        const theirColumnsDict: Dictionary<string[]> = {};
        theirColumns.forEach(row => {
          if (!(row.TABLE_NAME in theirColumnsDict)) {
            theirColumnsDict[row.TABLE_NAME] = [];
          }
          theirColumnsDict[row.TABLE_NAME].push(row.COLUMN_NAME.toLowerCase());
        });

        // What indexes they have and we don't
        this.indexDiff(ourIndexes, theirIndexes).forEach(row =>
          rollingSQL.push({
            table: row.TABLE_NAME,
            sql: `ALTER TABLE ${row.TABLE_NAME} DROP INDEX \`${row.INDEX_NAME}\`;`,
          })
        );

        // ALTER TABLE for all columns
        const regexp = new RegExp('CREATE TABLE IF NOT EXISTS([\\s\\S]*?)PRIMARY KEY', 'gmi');
        const tables = ourSchema.tables.sort((a, b) => (a.name > b.name ? 1 : -1));
        for (const {name, schema} of tables) {
          if (schema) {
            const match = regexp.exec(schema);
            regexp.lastIndex = 0;
            if (match) {
              const action = name in theirColumnsDict ? 'ADD' : 'MODIFY';
              let alterSQL = `ALTER TABLE ${match[1]
                .replace('(', '')
                .slice(0, -4)
                .replace(/\n/g, '\n ' + action + ' COLUMN ')}`;
              // Modify existing columns
              if (name in theirColumnsDict) {
                theirColumnsDict[name].forEach(c => {
                  const regex = new RegExp('ADD COLUMN\\s*`' + c + '`', 'gi');
                  alterSQL = alterSQL.replace(regex, `MODIFY COLUMN \`${c}\``);
                });
                // If for some reason `id` is missing, it has to be a primary key.
                if (!theirColumnsDict[name].includes('id')) {
                  alterSQL += ',\n ADD PRIMARY KEY (`id`)';
                }
              }
              const tableIndexes = addIndexes.filter(row => row.TABLE_NAME === name);
              if (tableIndexes.length > 0) {
                alterSQL += ',\n';
                alterSQL += tableIndexes
                  .map(
                    row => `ADD ${row.NON_UNIQUE === 0 ? 'UNIQUE' : ''} INDEX \`${row.INDEX_NAME}\` (${row.COLUMNS})`
                  )
                  .join(',\n');
              }

              rollingSQL.push({table: name, sql: alterSQL + ';'});
            } else {
              console.error('NO MATCH', name);
            }
          }
        }

        for (const sql of rollingSQL) {
          try {
            await orgSql.query(sql.sql);
          } catch (e) {
            const tableName = sql.table;
            await this.handleError(e, orgSql, sql.sql, tableName);
            console.error(e);
          }
        }
        // await orgSql.query(rollingSQL.join('\n\n'));
        break;

      default:
        throw new Error('Unknown task type for SQLIntegration');
    }

    await orgSql.destroy();

    return [];
  }

  async postRun(
    task: Task,
    managerRef: admin.database.Reference,
    tracker?: number | null
  ): Promise<InitialTask<any>[]> {
    return [];
  }

  async getTasks(
    timeOffset: number | null,
    organizations: Set<string>,
    days?: number,
    from?: string,
    subType?: string,
    refId?: string,
    isUsage?: boolean
  ): Promise<InitialTask[]> {
    const taskTimeOffset: number = 21 * 60;
    if (timeOffset !== null && timeOffset !== taskTimeOffset) {
      return [];
    }

    const databaseOrganizations: string[] = await organizationsService.listActiveWithSQLDatabases();

    const dateRange = {start: new Date(), end: new Date(), exclusive: false};
    return databaseOrganizations.map(organization => ({
      refId: organization,
      type: this.type,
      subType: 'sync_schema',
      dates: dateRange,
      priority: true,
    }));
  }

  private indexDiff(existingIndexes: any[], otherIndexes: any[]) {
    const indexKey = (row: any) =>
      [row.TABLE_NAME, row.INDEX_NAME, row.COLUMNS, row.NON_UNIQUE].join('-').toLowerCase();
    const existing: Set<string> = new Set<string>(existingIndexes.map(r => indexKey(r))); // What indexes exist
    return otherIndexes.filter(row => !existing.has(indexKey(row)));
  }
}
