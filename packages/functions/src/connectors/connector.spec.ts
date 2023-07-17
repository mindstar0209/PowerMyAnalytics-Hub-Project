import {DataConnector} from './base/base.connector';
import {ProviderAccountDocument} from './base/account.document';
import {expect} from 'expect';
import {ConfigItem, SchemaItem} from '../../../shared/types/connector';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
import {calcFormula} from '../utils/sum-objects/sum-objects';
import {DateRange} from '../../../shared/interfaces/date-range';
import {toShortISO} from '../../../shared/utils/date/date';
import {accountsService, sql} from '../services';
import {flatArrayList} from '../utils/flat-array/flat-array';

// const parallel = require('mocha.parallel');

export class DataConnectorTest {
  account!: ProviderAccountDocument;
  config!: ConfigItem[];
  schema!: SchemaItem[];
  queries!: Dictionary<any[]>;

  constructor(private connector: DataConnector, private accountId: string) {
    connector.schemaMaker.ttl = -1;
  }

  testReportTypes() {
    it('reportTypes should be defined', () => {
      expect(this.connector.reportTypes.length).toBeGreaterThan(0);
    });
    it('reportTypes should not include "config"', () => {
      expect(this.connector.reportTypes.includes('config')).toBeFalsy();
    });
    it('reportTypes should not include "reports"', () => {
      expect(this.connector.reportTypes.includes('report')).toBeFalsy();
    });
  }

  testGetAccount() {
    it('Should get account from account ID', async () => {
      const accountSnapshot = await accountsService.accountRef(this.accountId).get();
      this.account = await this.connector.provider.getAccount(accountSnapshot);
    });
  }

  testAccountProfile() {
    let profile: Omit<ProviderAccountDocument, 'token' | 'type' | 'organizations'>;
    it('Should get profile from token', async () => {
      expect(this.account).toBeDefined();
      profile = await this.connector.provider.account(this.account.token);
    });

    it('Profile should contain id', () => {
      expect(profile).toBeDefined();
      const id = profile.id;
      expect(['string', 'number'].indexOf(typeof id) > -1).toBeTruthy();
      expect(id).toBeTruthy();
    });

    it('Profile should contain none-empty name', () => {
      expect(profile).toBeDefined();
      expect(profile.name).toBeTruthy();
    });

    it('Profile should contain email', () => {
      expect(profile).toBeDefined();
      expect('email' in profile).toBeTruthy();
    });

    it('Profile should contain photoURL', () => {
      expect(profile).toBeDefined();
      expect('photoURL' in profile).toBeTruthy();
    });

    it('ID method should return a none-empty string', () => {
      expect(profile).toBeDefined();
      const id = this.connector.provider.id(profile as ProviderAccountDocument);
      expect(['string', 'number'].indexOf(typeof id) > -1).toBeTruthy();
      expect(id).toBeTruthy();
    });
  }

  testAccountConfig() {
    it('Should get config', async () => {
      this.config = await this.connector.accountConfig(this.account);
      expect(Array.isArray(this.config)).toBeTruthy();
    });

    const cmk = this.connector.configMainKey;
    if (cmk) {
      it('Config should match configMainKey', () => {
        expect(this.config).toBeDefined();

        const names = new Set(this.config.map(c => c.name));
        expect(names.has(cmk)).toBeTruthy();
      });

      it('Config mainKey should not have commas', () => {
        expect(this.config).toBeDefined();

        const mainItem: ConfigItem | undefined = this.config.find(c => c.name === cmk);
        if (mainItem && (mainItem.type === 'SELECT_SINGLE' || mainItem.type === 'SELECT_MULTIPLE')) {
          for (const option of mainItem.options as any[]) {
            expect(String(option.value).indexOf(',')).toBe(-1);
          }
        }
      });
    }

    it('Config should not include accountId / organizationId', () => {
      expect(this.config).toBeDefined();

      const names = new Set(this.config.map(c => c.name));
      expect(names.has('accountId')).toBeFalsy();
      expect(names.has('organizationId')).toBeFalsy();
    });

    it('Should re-get account from account ID', async () => {
      const accountSnapshot = await accountsService.accountRef(this.accountId).get();
      this.account = await this.connector.provider.getAccount(accountSnapshot);
    });
  }

  testSchema() {
    it('Should get schema', async () => {
      const config: any = {currency: 'ILS'};
      if (this.connector.configMainKey) {
        config[this.connector.configMainKey] = '';
      }
      if (this.connector.configSecondaryKey) {
        config[this.connector.configSecondaryKey] = '';
      }

      const req: any = {query: {config: JSON.stringify(config)}};

      this.schema = await this.connector.schema(req, false);
      expect(Array.isArray(this.schema)).toBeTruthy();
    });

    if (this.connector.isCurrencySupported) {
      it('Should expect currency ILS', () => {
        expect(this.schema).toBeDefined();

        for (let item of this.schema) {
          if (item.dataType === 'NUMBER' && item.semantics && item.semantics.semanticGroup === 'CURRENCY') {
            expect(item.semantics.semanticType).toEqual('CURRENCY_ILS');
          }
        }
      });
    }

    it('Should log if there are any fields that should be currency', () => {
      expect(this.schema).toBeDefined();

      let allGood = true;

      for (let item of this.schema) {
        if (
          item.dataType !== 'NUMBER' ||
          (item.semantics && (item.semantics.semanticType === 'PERCENT' || item.semantics.semanticGroup === 'CURRENCY'))
        ) {
          continue;
        }

        const name = item.name.toLowerCase();

        if (
          (name.includes('cpc') ||
            name.includes('cpm') ||
            name.includes('cost') ||
            name.includes('revenue') ||
            (name.includes('spend') &&
              !name.includes('suspended') &&
              !name.includes('pending') &&
              !name.includes('credits')) ||
            name.includes('spent') ||
            name.includes('cpa') ||
            name.includes('price') ||
            (name.includes('fee') && !name.includes('feet') && !name.includes('feedback') && !name.includes('feed'))) &&
          !(name.includes('numerator') || name.includes('denominator'))
        ) {
          if (item.requestColumn) {
            // TODO make sure column is DOUBLE not INT
            item.tables.forEach((table: any) => {
              console.error(
                'ALTER TABLE `' +
                  this.connector.type +
                  '_' +
                  table +
                  '` CHANGE ' +
                  item.requestColumn +
                  ' ' +
                  item.requestColumn +
                  ' DOUBLE NULL DEFAULT NULL COMMENT "currency";'
              );
            });
          } else {
            console.warn('Item Should be Currency?', JSON.stringify(item));
          }
          console.log('NOT ALL GOOD CURRENCY');
          allGood = false;
        }
      }

      expect(allGood).toBeTruthy();
    });

    it('Should log if there are any fields that should be percent', () => {
      expect(this.schema).toBeDefined();

      let allGood = true;

      for (let item of this.schema) {
        if (
          item.dataType !== 'NUMBER' ||
          (item.semantics && (item.semantics.semanticType === 'PERCENT' || item.semantics.semanticGroup === 'CURRENCY'))
        ) {
          continue;
        }

        const name = item.name.toLowerCase();

        if (name.includes('rate') && !name.includes('generate') && !name.includes('collaborate')) {
          if (item.requestColumn) {
            item.tables.forEach((table: any) => {
              console.error(
                'ALTER TABLE `' +
                  this.connector.type +
                  '_' +
                  table +
                  '` CHANGE ' +
                  item.requestColumn +
                  ' ' +
                  item.requestColumn +
                  ' DOUBLE NULL DEFAULT NULL COMMENT "percent";'
              );
            });
          } else {
            console.warn('Item Should be percent?', JSON.stringify(item));
          }
          allGood = false;
        }
      }

      expect(allGood).toBeTruthy();
    });

    it('Schema fields should have tables array', () => {
      expect(this.schema).toBeDefined();

      for (const f of this.schema) {
        expect(Array.isArray(f.tables)).toBeTruthy();
      }
    });

    const schemaColumnPattern = /^[a-zA-Z0-9_]*$/;

    it("Schema column name shouldn't have special characters", () => {
      expect(this.schema).toBeDefined();

      for (const f of this.schema) {
        expect(f.name).toMatch(schemaColumnPattern);
      }
    });

    it("Schema shouldn't have two columns with the same name", () => {
      expect(this.schema).toBeDefined();

      let duplicates = false;
      this.schema.forEach((col, i) => {
        this.schema.forEach((col2, j) => {
          if (j > i) {
            if (col.name === col2.name) {
              duplicates = true;
              console.error('name', name);
              console.error('tables1', col.tables);
              console.error('tables2', col2.tables);
            }
          }
        });
      });
      expect(duplicates).toBeFalsy();
    });

    it("Schema shouldn't have two columns with the same label", () => {
      expect(this.schema).toBeDefined();

      let duplicates = false;
      this.schema.forEach((col, i) => {
        this.schema.forEach((col2, j) => {
          if (j > i) {
            if (col.label === col2.label) {
              duplicates = true;
              console.error(col.label, col.name, col2.name);
            }
          }
        });
      });
      expect(duplicates).toBeFalsy();
    });

    it('Schema formulas should be calculable', () => {
      expect(this.schema).toBeDefined();

      // Build fake data
      const fakeDimensions: Dictionary = {};
      const fakeData: Dictionary = {};
      this.schema.forEach(s => {
        if (s.semantics) {
          if (s.semantics.conceptType === 'DIMENSION') {
            if (s.semantics.semanticType === 'YEAR_MONTH_DAY') {
              fakeDimensions[s.name] = '20200101';
            } else if (s.semantics.semanticType === 'YEAR_MONTH_DAY_HOUR') {
              fakeDimensions[s.name] = '2020010116';
            } else {
              fakeDimensions[s.name] = 'random string';
            }
          } else {
            fakeData[s.name] = 1;
          }
        } else {
          fakeData[s.name] = 1;
        }
      });

      let didFail = false;

      for (const s of this.schema.filter(s => s.formula)) {
        try {
          calcFormula(fakeDimensions, [fakeData], fakeData, s.formula as string);
        } catch (e) {
          console.error(s.formula, e);
          didFail = true;
        }
      }
      expect(didFail).toBeFalsy();
    });

    if (this.connector.googleAnalyticsConfig) {
      it('Schema should include all googleAnalyticsConfig fields', () => {
        expect(this.schema).toBeDefined();

        const gaFields = flatArrayList(Object.values(this.connector.googleAnalyticsConfig));

        const schemaSet = new Set(this.schema.map(col => col.name));
        gaFields.forEach(f => {
          expect(schemaSet.has(f)).toBeTruthy();
        });
      });
    }
  }

  testQueries() {
    it('Should get queries from account', async () => {
      expect(this.account).toBeDefined();

      this.queries = (await this.connector.reportQueries(this.account)) as Dictionary<any[]>;
      expect(Object.keys(this.queries).length).toBeGreaterThan(0);
    });

    it('Queries should have a value', () => {
      expect(this.queries).toBeDefined();

      Object.values(this.queries).forEach((vals: any[]) => {
        expect(vals.length).toBeGreaterThan(0);
        vals.forEach(v => {
          expect(Object.keys(v).length).toBeGreaterThan(0);
        });
      });
    });

    const cmk = this.connector.configMainKey;
    if (cmk) {
      it('Queries should use config main key', () => {
        expect(this.queries).toBeDefined();

        Object.values(this.queries).forEach((vals: any[]) => {
          vals.forEach(v => {
            expect(v).toHaveProperty(cmk);
          });
        });
      });

      it('Method getConfigName should be define in the connector', () => {
        expect(this.queries).toBeDefined();

        const firstQuery = Object.values(this.queries)[0][0];
        expect(this.connector.getConfigName(this.account, firstQuery)).not.toEqual('UNKNOWN');
      });
    }
  }

  testQueryIndexes() {
    flatArrayList(Object.values(this.connector.childTables)).forEach(t => this.connector.dontFetch.delete(t)); // child tables should also have indexes
    const TablesWithIndexes = this.connector.reportTypes.filter(
      t => !this.connector.dontFetch.has(t) && !(t in this.connector.childTables)
    );

    TablesWithIndexes.forEach(type => {
      describe(type, () => {
        let indexSets: Set<any>[];

        // function - returns true if sets equal
        const indexExists = (f: any[]) =>
          indexSets.find((s: Set<any>) => {
            const union = new Set([...Array.from(s), ...f].map(s => s.toLowerCase()));
            return union.size === s.size && union.size === f.length;
          });

        const table = this.connector.type + '_' + type;

        let fields: string[];
        // @ts-ignore
        before(async () => {
          const indexes = await sql.query(`SHOW INDEX FROM ${table}`);

          // grouping indexes
          const mapIndexes: Dictionary<Set<any>> = {};
          indexes.forEach(element => {
            // if (element.Non_unique) {
            if (!(element.Key_name in mapIndexes)) {
              mapIndexes[element.Key_name] = new Set();
            }
            mapIndexes[element.Key_name].add(element.Column_name);
            // }
          });

          indexSets = Object.keys(mapIndexes).map(key => mapIndexes[key]);

          if (this.queries && this.queries[type].length > 0) {
            const fieldsSet: Set<string> = new Set<string>();
            this.queries[type].forEach(t => {
              Object.keys(t).forEach(f => {
                fieldsSet.add(f);
              });
            });
            fields = Array.from(fieldsSet);
          }
        });

        it(`Should include index of query fields`, async () => {
          expect(fields).toBeDefined();

          const exists = indexExists(fields);
          if (!exists) {
            console.warn(`CREATE INDEX ${fields.join('__')} ON ${table}(${fields.join(',')}) USING BTREE;`);
          }
          expect(exists).toBeTruthy();
        });

        let dates: Set<string> = new Set<string>([]);
        if (type in this.connector.datesConfig) {
          (this.connector.datesConfig as any)[type].options
            .map(({value}: {value: string}) => value)
            .forEach((d: any) => dates.add(d));
        } else if (!(type in this.connector.lifetimeReporting)) {
          dates.add(this.connector.dateColumn);
        }

        if (!this.connector.dateRangeInvariant.has(type)) {
          dates.forEach(d => {
            it(`Should include index of query fields + ${d}`, async () => {
              expect(fields).toBeDefined();

              const indexFields = [...fields, d];
              const exists = indexExists(indexFields);
              if (!exists) {
                console.warn(
                  `CREATE INDEX ${indexFields.join('__')} ON ${table}(${indexFields.join(',')}) USING BTREE;`
                );
              }
              expect(exists).toBeTruthy();

              if (exists) {
                // date should be last in the index
                const indexArray = Array.from(exists);
                const dIndex = indexArray.indexOf(d);

                expect(dIndex).toEqual(indexArray.length - 1);
              }
            });
          });
        }

        if (type in this.connector.lifetimeReporting) {
          const lifetimeDates: Set<string> = new Set<string>(dates);
          lifetimeDates.add(this.connector.lifetimeReporting[type][0]);
          lifetimeDates.forEach(d => {
            const lifetimeFields = this.connector.lifetimeReporting[type][1].concat([d]);
            it(`Should lifetime reporting include index of query fields + ${lifetimeFields.join(', ')}`, async () => {
              expect(fields).toBeDefined();

              const indexFields = Array.from(new Set([...fields, ...lifetimeFields]));
              const exists = indexExists(indexFields);
              if (!exists) {
                console.warn(
                  `CREATE INDEX ${indexFields.join('__')} ON ${table}(${indexFields.join(',')}) USING BTREE;`
                );
              }
              expect(exists).toBeTruthy();
            });
          });
        }

        const joinKey = (name: string, obj: any) => {
          if (obj.extra) {
            Object.keys(obj.extra).forEach(n => joinKey(n, obj.extra[n]));
          }

          if (name === type) {
            it(`Should include index of fields: ${obj.keys.join(', ')} because of join`, async () => {
              const exists = indexExists(obj.keys);
              if (!exists) {
                console.warn(`CREATE INDEX ${obj.keys.join('__')} ON ${table}(${obj.keys.join(',')}) USING BTREE;`);
              }
              expect(exists).toBeTruthy();
            });
          }
        };

        Object.values<any>(this.connector.tablesJoin).forEach((t: any) => {
          Object.entries(t).forEach(([n, v]: [string, any]) => joinKey(n, v));
        });
      });
    });
  }

  testReports() {
    const start = new Date();
    start.setDate(start.getDate() - 2);
    const dateRange: DateRange = {start, end: new Date()};

    this.connector.reportTypes.forEach(type => {
      it(`Should '${type}' with all fields work`, async () => {
        expect(this.queries).toBeDefined();
        expect(this.queries[type].length).toBeGreaterThan(0);

        const config = {type, ...this.queries[type][0]};

        const reportType = this.connector.constructor.name.replace('Connector', 'ReportDataConfig');
        console.log(`
const connector = new ${this.connector.constructor.name}();
const accountSnapshot = await accountsService.accountRef('${this.accountId}').get();
const account = await  connector.provider.getAccount(accountSnapshot);

const dateRange = {
  start: new Date('${toShortISO(dateRange.start)}'),
  end: new Date('${toShortISO(dateRange.end)}'),
};
const config: ${reportType} = ${JSON.stringify(config)} as ${reportType};
await connector.syncData(account, dateRange, config);
                `);

        const data = await this.connector.syncData(this.account, dateRange, config);
        expect(Array.isArray(data)).toBeTruthy();
      });
    });
  }

  test() {
    this.testReportTypes();

    this.testGetAccount();
    describe('Account Profile', this.testAccountProfile.bind(this));

    describe('Config', this.testAccountConfig.bind(this));
    describe('Schema', this.testSchema.bind(this));

    describe('Queries', this.testQueries.bind(this));
    describe('DB Indexes', this.testQueryIndexes.bind(this));

    // const that = this;
    // describe('Sync Data', function () {
    //   this.timeout(600000);
    //   parallel('Reports', that.testReports.bind(that));
    // });
  }
}
