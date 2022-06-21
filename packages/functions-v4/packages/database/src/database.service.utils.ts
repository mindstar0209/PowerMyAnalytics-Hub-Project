import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

const columnPattern = /^[a-zA-Z0-9_.]*$/;

const sqlTypeToJavascriptType: Dictionary<string> = {
  datetime: 'DATETIME',
  date: 'DATE',
  text: 'TEXT',
  mediumtext: 'TEXT',
  char: 'TEXT',
  varchar: 'TEXT',
  enum: 'TEXT',
  int: 'INTEGER',
  bigint: 'INTEGER',
  tinyint: 'INTEGER',
  double: 'DOUBLE',
  float: 'DOUBLE',
};

function strToDate(str: string) {
  if (str.match(/^[a-zA-Z]/g) !== null) {
    return Number.NaN;
  }

  return Date.parse(str);
}

export class SQLGenerator {
  static verifyColumnName(name: string) {
    if (!columnPattern.test(name)) {
      throw new Error(`Column "${name}" contains illegal characters! Only allowed a-z|A-Z|0-9|_|.`);
    }
  }

  static columnType(values: any[]) {
    const cleanValues = values.filter(Boolean); // Remove nulls, undefined, empty string

    if (cleanValues.every(v => !(v instanceof Date) && !isNaN(v))) {
      const numbers = cleanValues.map(Number);
      if (numbers.every(n => Number.isInteger(n))) {
        return 'bigint';
      }
      return 'double';
    }

    const timestamps = cleanValues.map(v => (v instanceof Date ? v.getTime() : strToDate(v)));
    if (timestamps.every(d => !isNaN(d))) {
      if (timestamps.every(d => d % (1000 * 60 * 60 * 24) === 0)) {
        // Just date no time
        return 'date';
      }
      return 'datetime';
    }

    return 'text';
  }

  static addColumn(table: string, column: string, values: any[]) {
    SQLGenerator.verifyColumnName(column);
    const type = SQLGenerator.columnType(values);
    return `ALTER TABLE  \`${table}\` ADD  \`${column}\` ${type} NULL DEFAULT NULL`;
  }

  static modifyColumn(table: string, column: string, type: string) {
    SQLGenerator.verifyColumnName(column);
    return `ALTER TABLE  \`${table}\` CHANGE \`${column}\` \`${column}\` ${type} NULL DEFAULT NULL`;
  }

  static collectColumns(sampleData: any[]): Set<string> {
    return new Set(sampleData.map(Object.keys).reduce((a, b) => a.concat(b), []));
  }

  static createTable(table: string, sampleData: any[]) {
    const columnNames = this.collectColumns(sampleData);
    columnNames.forEach(SQLGenerator.verifyColumnName);

    if (columnNames.has('id')) {
      columnNames.delete('id');
    }

    const columnString = Array.from(columnNames)
      .filter(c => c.length <= 63)
      .map(c => `\`${c}\` ${SQLGenerator.columnType(sampleData.map(r => r[c]))} NULL`);

    return `CREATE TABLE IF NOT EXISTS \`${table}\` (id bigint NOT NULL AUTO_INCREMENT, ${columnString.join(
      ', '
    )}, PRIMARY KEY (id))`;
  }

  static sqlTypeToJavascriptType(type: string): string {
    if (!(type in sqlTypeToJavascriptType)) {
      throw new Error(`${type} is not a known sql type`);
    }
    return sqlTypeToJavascriptType[type];
  }
}
