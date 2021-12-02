import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SQLDatabaseService} from '../sql-database/sql-database.service';

export class SystemLogEntry {
  insertId?: number|string;

  constructor(private sql: SQLDatabaseService, private _table: string) {
  }

  private get table() {
    return 'pma-meta`.`' + this._table;
  }

  async insert(entry: Dictionary | Dictionary[]) {
    const okPacket: any = await this.sql.insert(this.table, entry);

    this.insertId = okPacket.insertId;
    console.log('Log ID', this.insertId);
  }

  async update(entry: Dictionary) {
    if (!this.insertId) {
      throw new Error('Can\'t update log that wasn\'t inserted');
    }
    return this.sql.update(this.table, entry, {id: this.insertId});
  }
}

export class SystemLogsService {
  private static sql: SQLDatabaseService;

  static init(sql: SQLDatabaseService) {
    SystemLogsService.sql = sql;
  }

  static async log(table: string, entry: Dictionary | Dictionary[]) {
    const log = new SystemLogEntry(SystemLogsService.sql, table);
    await log.insert(entry);
    return log;
  }
}
