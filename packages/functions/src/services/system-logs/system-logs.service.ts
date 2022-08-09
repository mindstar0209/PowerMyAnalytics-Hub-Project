import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SQLDatabaseService} from '../sql-database/sql-database.service';

export class SystemLogEntry {
  insertId?: number | string;
  isDBAvailable = true;

  constructor(private sql: SQLDatabaseService, private _table: string, private timeout?: number) {
  }

  private get table() {
    return 'pma-meta`.`' + this._table;
  }

  async insert(entry: Dictionary | Dictionary[]) {
    if (!this.isDBAvailable) {
      return;
    }

    try {
      // Short timeout for insert. We do not want to hog the DB if it is failing us (metadata lock etc...)
      const okPacket: any = await this.sql.insert(this.table, entry, {timeout: this.timeout || 5000});

      this.insertId = okPacket.insertId;
      console.log('Log ID', this.insertId);
    } catch (e) {
      console.log('Database is not available', e.message);
      this.isDBAvailable = false;
    }
  }

  async update(entry: Dictionary) {
    if (!this.isDBAvailable) {
      return;
    }

    if (!this.insertId) {
      throw new Error('Can\'t update log that wasn\'t inserted');
    }
    return this.sql.update(this.table, entry, {id: this.insertId}, {timeout: this.timeout || 5000});
  }
}

export class SystemLogsService {
  private static sql: SQLDatabaseService;

  static init(sql: SQLDatabaseService) {
    SystemLogsService.sql = sql;
  }

  static async log(table: string, entry: Dictionary | Dictionary[], timeout?: number) {
    const log = new SystemLogEntry(SystemLogsService.sql, table, timeout);
    await log.insert(entry);
    return log;
  }
}
