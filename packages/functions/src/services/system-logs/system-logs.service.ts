import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SQLDatabaseService} from '../sql-database/sql-database.service';

export class SystemLogEntry {
  insertId?: number | string;
  isDBAvailable = true;

  constructor(private sql: SQLDatabaseService, private _table: string) {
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
      const okPacket: any = await this.sql.insert(this.table, entry, {timeout: 1000});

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
