import {SchemaItem} from '@pma/shared/types/connector';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {splitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import moment from 'moment-timezone';

const faker = require('faker');

export class DummyData {
  _seed = this.initialSeed;

  private idValues: string[] = [];

  constructor(
    private initialSeed: number = 42,
    private magnitude: number = 100,
    private dataSourceLogo: string = 'logo-horizontal-cb'
  ) {
    this.generateIdValues();
    if (!dataSourceLogo) {
      dataSourceLogo = 'logo-horizontal-cb';
    }
  }

  private hashTable: Dictionary<number> = {};

  private strHash(str: string) {
    if (!(str in this.hashTable)) {
      // Limit the number of characters to keep the seed value reasonably small
      this.hashTable[str] = str
        .split('')
        .slice(0, 10)
        .reduce((a, b) => a * 10 + b.charCodeAt(0), 0);
    }
    return this.hashTable[str];
  }

  generateIdValues(length = 100) {
    // Generate fixed values for ID fields
    let id = 1127197401;

    for (let i = 0; i < length; i++) {
      this.idValues.push((id++).toString());
    }
  }

  // return the number between [0,1]
  random() {
    // Pseudorandom function https://stackoverflow.com/questions/521295/seeding-the-random-number-generator-in-javascript
    const x = Math.sin(this._seed) * 10000;
    return x - Math.floor(x);
  }

  randomItem(array: Array<any>) {
    const index = Math.floor(this.random() * array.length);
    return array[index];
  }

  seed(row: number, column: string, date?: Date): void {
    this._seed = this.initialSeed * row + this.strHash(column);
    if (date) {
      this._seed += this.strHash(date.toISOString());
    }
  }

  metric(mean?: number, round = true): number {
    if (!mean) {
      return 0;
    }

    // Return a number between 80% and 120%
    const value = (mean * 0.8 + this.random() * (mean * 0.4)) * (this.magnitude / 100);

    if (round) {
      return Math.round(value);
    }
    return value;
  }

  dimension(type?: string): string {
    faker.seed(this._seed);

    const fakerType = type || 'lorem.words';
    let func = faker;
    for (const k of fakerType.split('.')) {
      func = func[k]; // faker.lorem.words();
    }

    let result = func();
    if (type?.startsWith('image')) {
      result += '?cache_breaker=' + this._seed;
    }
    return result;
  }

  data(items: SchemaItem[], dateRange: DateRange, rowsPerDay = 100): any[] {
    const rows: any[] = [];
    // Create rows for each day
    for (const {start} of splitDateRange(dateRange, 1)) {
      // create $rowsPerDay rows for each day
      for (let i = 0; i < rowsPerDay; i++) {
        const row: any = {};
        for (const item of items) {
          // Set seed
          this.seed(rows.length + 1, item.name, start);

          // Default values
          if (item.name === 'Trial') {
            row[item.name] = 'Active';
          } else if (item.name === 'Subscription') {
            row[item.name] = '111111111';
          } else if (item.name === 'Payment') {
            row[item.name] = 'https://www.powermyanalytics.com/';
          } else if (item.name === 'dataSourceLogo') {
            row[item.name] = `https://hub.powermyanalytics.com/assets/images/providers/${this.dataSourceLogo}.png`;
          } else if (
            item.semantics?.semanticGroup &&
            item.semantics?.semanticGroup === 'DATETIME' &&
            item.semantics.semanticType
          ) {
            // Dates, formatted using Moment https://momentjs.com/docs/#/displaying/format/
            const dateString = item.semantics.semanticType
              .replace('DAY_OF_WEEK', 'd') // 0 1 ... 5 6
              .replace('QUARTER', 'Q') // 1 2 3 4
              .replace('YEAR', 'YYYY')
              .replace('MONTH', 'MM')
              .replace('WEEK', 'W') // 1 2 ... 52 53
              .replace('DAY', 'DD')
              .replace('HOUR', 'HH')
              .replace(/_/g, '');

            row[item.name] = moment(start).format(dateString);
          } else if (item.name.toLowerCase().endsWith('_id')) {
            // ID fields use values from a fixed set
            row[item.name] = this.randomItem(this.idValues);
          } else if (item.dataType === 'NUMBER' && item.semantics?.conceptType === 'METRIC') {
            row[item.name] = this.metric(item.dummy?.mean, item.dummy?.round ?? true);
          } else {
            // Dimension
            if (item.faker?.class === 'CUSTOM' && item.faker?.customCsv) {
              const customValues = item.faker.customCsv.split(',');
              row[item.name] = this.randomItem(customValues).trim();
            } else {
              const type = item.faker ? [item.faker.class, item.faker.subclass].join('.') : undefined;
              row[item.name] = this.dimension(type);

              // In some cases the faker value will be a number, but the schema expects a string
              if (item.dataType === 'STRING' && typeof row[item.name] === 'number') {
                row[item.name] = String(row[item.name]);
              }
            }
          }
        }
        rows.push(row);
      }
    }
    return rows;
  }
}
