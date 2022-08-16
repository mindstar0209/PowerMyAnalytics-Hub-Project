import {SchemaItem} from '@pma/shared/types/connector';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {splitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

const faker = require('faker');

export class DummyData {
  _seed = this.initialSeed;

  constructor(private initialSeed: number = 42) {}

  private hashTable: Dictionary<number> = {};

  private strHash(str: string) {
    if (!(str in this.hashTable)) {
      this.hashTable[str] = str.split('').reduce((a, b) => a * 10 + b.charCodeAt(0), 0);
    }
    return this.hashTable[str];
  }

  random() {
    // Pseudorandom function https://stackoverflow.com/questions/521295/seeding-the-random-number-generator-in-javascript
    const x = Math.sin(this._seed) * 10000;
    return x - Math.floor(x);
  }

  seed(row: number, column: string): void {
    this._seed = this.initialSeed * row + this.strHash(column);
  }

  metric(mean?: number, round = true): number {
    if (!mean) {
      return 0;
    }

    // Return a number between 80% and 120%
    const value = mean * 0.8 + this.random() * (mean * 0.4);

    if (round) {
      return Math.round(value);
    }
    return value;
  }

  dimension(type?: string): string {
    const fakerType = type || 'lorem.words';
    let func = faker;
    for (const k of fakerType.split('.')) {
      func = func[k]; // faker.lorem.words();
    }
    faker.seed(this._seed);
    return func();
  }

  data(items: SchemaItem[], dateRange: DateRange, rowsPerDay = 10): any[] {
    const rows: any[] = [];
    // Create rows for each day
    for (const {start} of splitDateRange(dateRange, 1)) {
      // create $rowsPerDay rows for each day
      for (let i = 0; i < rowsPerDay; i++) {
        const row: any = {};
        for (const item of items) {
          // Set seed
          this.seed(rows.length + 1, item.name);

          if (item.name === 'date') {
            row.date = start;
          } else if (item.dataType === 'NUMBER') {
            row[item.name] = this.metric(item.dummy?.mean, item.dummy?.round ?? true);
          } else {
            const type = item.dummy?.type; // TODO infer types like: currency, country, date, etc...
            row[item.name] = this.dimension(type);
          }
        }
        rows.push(row);
      }
    }
    return rows;
  }
}
