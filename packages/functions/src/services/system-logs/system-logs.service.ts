import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {sql} from '../sql-database/sql-database.service';

export class SystemLogEntry {
  insertId?: number;

  constructor(private _table: string) {
  }

  private get table() {
    return 'pma-meta`.`' + this._table;
  }

  async insert(entry: Dictionary | Dictionary[]) {
    const okPacket: any = await sql.insert(this.table, entry);

    this.insertId = okPacket.insertId;
    console.log('Log ID', this.insertId);
  }

  async update(entry: Dictionary) {
    if (!this.insertId) {
      throw new Error('Can\'t update log that wasn\'t inserted');
    }
    return sql.update(this.table, entry, {id: this.insertId});
  }
}

export class SystemLogsService {
  static async log(table: string, entry: Dictionary | Dictionary[]) {
    const log = new SystemLogEntry(table);
    await log.insert(entry);
    return log;
  }
}
