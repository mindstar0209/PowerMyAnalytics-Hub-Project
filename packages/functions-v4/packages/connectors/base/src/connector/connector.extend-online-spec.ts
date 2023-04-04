import {Connector} from './connector';
import {testAuthAccountOnline} from '../auth/auth.extend-online-spec';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem, Schema, SchemaItem} from '@pma/shared/types/connector';
import {calcFormula} from '@pma-functions/shared/src/sum-objects/sum-objects';
import {ConnectorReport, DateInvariantConnectorReport, LifetimeConnectorReport} from './report/connector.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../data-response/data-response';
import {accountsService, sql} from '@pma-functions/core/src/services';
import {setupFirebaseOnlineEnvironment} from '@pma-functions/core/src/firebase.extend-online-spec';
import {functionsURL} from '@pma-functions/core/src/constants';
import fetch from 'node-fetch';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';

type AdditionalContext = {config: ConfigItem[]; schema: SchemaItem[]} & Dictionary;

// TODO move all possible tests to test.each

export function testConnectorOnline(
  context: {connector: Connector; accountId: string; organizationId: string} & AdditionalContext
) {
  setupFirebaseOnlineEnvironment();

  const authContext: any = {auth: context.connector.provider.auth, accountId: context.accountId};
  testAuthAccountOnline(authContext);

  const providerType = context.connector.provider.type.replace(/_/g, '-');
  const connectorType = context.connector.type.replace(/_/g, '-');
  const connectorEndpoint = `connectors-${providerType}-${connectorType}-http/`;
  describe('Connector HTTP Endpoints', () => {
    function request(path: string, method?: string, params?: any, body?: any) {
      const options: any = {
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer 2368392c-fd6f-41f9-8c2d-b873ba6cf9eb',
        },
      };
      if (method) {
        options.method = method;
      }
      if (body) {
        options.body = JSON.stringify(body);
      }
      const queryParams = new URLSearchParams({
        accountId: accountsService.id(authContext.account),
        organizationId: context.organizationId,
        ...params,
      });
      const url = `${functionsURL}${connectorEndpoint}${path}?${queryParams.toString()}`;
      console.log('Requesting', {url, ...options, query: queryParams});
      return fetch(`${functionsURL}${connectorEndpoint}${path}?${queryParams.toString()}`, options);
    }

    let config: ConfigItem[];
    it(`${connectorEndpoint}config`, async () => {
      const response = await request('config', 'GET');
      config = await response.json();
      expect(response.status).toBe(200);
      expect(config).toBeTruthy();
    }, 10000);

    let schema: Schema;
    it(`${connectorEndpoint}schema`, async () => {
      const response = await request('schema', 'GET');
      schema = await response.json();
      expect(response.status).toBe(200);
      expect(schema).toBeTruthy();
    }, 30000);

    it(`${connectorEndpoint}report`, async () => {
      expect(config).toBeDefined();
      expect(schema).toBeDefined();

      const requestSchema = schema.filter(c => c.requestColumn);
      const randomSchemaItem = requestSchema[Math.floor(Math.random() * requestSchema.length)];
      const params = {
        fields: randomSchemaItem.name,
        start: toShortISO(new Date(Date.now() - dayTime)), // for isDateRangeExclusive reports start date must be different from end date
        end: toShortISO(new Date(new Date(Date.now()))),
        source: 'google_data_studio',
      };

      const body: any = {config: {}};
      for (const item of config) {
        if (item.type.startsWith('SELECT') && item.options!.length > 0) {
          body.config[item.name] = item.options![0].value;
        }
      }

      const response = await request('report', 'POST', params, body);
      const report = await response.json();
      expect(response.status).toBe(200);
      expect(report).toBeTruthy();
    }, 30000);
  });

  describe('Account Config', () => {
    it('should get config', async () => {
      expect(authContext.account).toBeDefined();
      context.config = await context.connector.config.get(authContext.account);
    });

    it('config should not include accountId / organizationId', () => {
      expect(context.config).toBeDefined();

      const names = new Set(context.config.map(c => c.name));
      expect(names.has('accountId')).toBeFalsy();
      expect(names.has('organizationId')).toBeFalsy();
    });

    // Reacquire account to get its latest changes from the config
    testAuthAccountOnline(authContext);

    for (const mainKey of context.connector.config.mainKeys) {
      it(`config should include main key "${mainKey}"`, () => {
        expect(context.config).toBeDefined();

        const names = new Set(context.config.map(c => c.name));
        expect(names.has(mainKey)).toBeTruthy();
      });

      it(`config main key "${mainKey}" should not have commas`, () => {
        expect(context.config).toBeDefined();

        const item = context.config.find(c => c.name === mainKey) as ConfigItem;
        if (item.type === 'SELECT_SINGLE' || item.type === 'SELECT_MULTIPLE') {
          for (const option of item.options as any[]) {
            expect(String(option.value).includes(',')).toBeFalsy();
          }
        }
      });
    }
  });

  describe('Schema', () => {
    it('should get schema', async () => {
      const config: any = {currency: 'ILS'};
      context.connector.config.mainKeys.forEach(k => (config[k] = new Set([])));

      context.schema = await context.connector.getSchema(config);
      expect(Array.isArray(context.schema)).toBeTruthy();
    }, 30000);

    it('should expect currency ILS', () => {
      expect(context.schema).toBeDefined();

      for (const item of context.schema) {
        if (item.dataType === 'NUMBER' && item.semantics && item.semantics.semanticGroup === 'CURRENCY') {
          expect(item.semantics.semanticType).toEqual('CURRENCY_ILS');
        }
      }
    });

    it('schema fields should have tables array', () => {
      expect(context.schema).toBeDefined();

      for (const item of context.schema) {
        expect(Array.isArray(item.tables)).toBeTruthy();
      }
    });

    it("Schema column name shouldn't have special characters", () => {
      expect(context.schema).toBeDefined();

      const schemaColumnPattern = /^[a-zA-Z0-9_]*$/;

      for (const item of context.schema) {
        expect(item.name).toMatch(schemaColumnPattern);
      }
    });

    it("Schema shouldn't have two columns with the same name", () => {
      expect(context.schema).toBeDefined();

      const set = new Set();
      let duplicates = false;
      for (const item of context.schema) {
        if (set.has(item.name)) {
          duplicates = true;
          console.error('name', item.name);
          const offendingItems = context.schema.filter(i => i.name === item.name);
          for (const oItem of offendingItems) {
            console.error('tables1', oItem.tables);
          }
          duplicates = true;
        }
        set.add(item.name);
      }

      expect(duplicates).toBeFalsy();
    });

    it('schema formulas should be calculable', () => {
      expect(context.schema).toBeDefined();

      // Build fake data
      const fakeDimensions: Dictionary = {};
      const fakeData: Dictionary = {};
      context.schema.forEach(s => {
        if (s.semantics && s.semantics.conceptType === 'DIMENSION') {
          if (s.semantics.semanticType === 'YEAR_MONTH_DAY') {
            fakeDimensions[s.name] = '20200101';
          } else if (s.semantics.semanticType === 'YEAR_MONTH_DAY_HOUR') {
            fakeDimensions[s.name] = '2020010116';
          } else if (s.semantics.semanticType === 'YEAR') {
            fakeDimensions[s.name] = '2020';
          } else if (s.semantics.semanticType === 'QUARTER') {
            fakeDimensions[s.name] = '1';
          } else if (s.semantics.semanticType === 'WEEK') {
            fakeDimensions[s.name] = '11';
          } else {
            fakeDimensions[s.name] = 'random string';
          }
        } else {
          fakeData[s.name] = 1;
        }
      });

      for (const s of context.schema.filter(s => s.formula)) {
        try {
          fakeData[s.name] = calcFormula(fakeDimensions, [fakeData], fakeData, s.formula as string);
        } catch (e) {
          console.log(s.name, fakeDimensions);
          e.message += `\n\nFormula: ${s.formula}`;
          throw e;
        }
      }
    });
  });

  describe.each(context.connector.reports)('Report "$type"', (report: ConnectorReport) => {
    let queries: Dictionary[];
    let reportQueries: Dictionary[];

    describe('Queries', () => {
      it('should get queries from account', async () => {
        expect(authContext.account).toBeDefined();
        queries = report.queries(authContext.account);
        reportQueries = report.reportQueries(authContext.account);
      });

      const {mainKeys} = context.connector.config;
      if (mainKeys.length) {
        it('queries should use config main key', () => {
          expect(queries).toBeDefined();

          for (const query of queries) {
            expect(query).toHaveProperty(mainKeys[0]);
          }
        });

        it('Method getConfigName should be defined', () => {
          expect(reportQueries).toBeDefined();
          expect(authContext.account).toBeDefined();

          expect(context.connector.config.getName(authContext.account, reportQueries[0])).not.toEqual('UNKNOWN');
        });
      }
    });

    if (report.isCache) {
      const types = [report.type];

      describe.each(types as string[])('Indexes for %s', (type: string) => {
        let indexSets: Set<any>[];

        // function - returns true if sets equal
        const indexExists = (f: any[]) =>
          indexSets.some((s: Set<any>) => {
            const union = new Set([...Array.from(s), ...f].map(s => s.toLowerCase()));
            return union.size === s.size && union.size === f.length;
          });

        const table = context.connector.type + '_' + type;

        let fields: string[];
        beforeAll(async () => {
          const indexes = await sql.query(`SHOW INDEX FROM ${table}`);

          // grouping indexes
          const mapIndexes: Dictionary<Set<any>> = {};
          indexes.forEach(element => {
            if (!(element.Key_name in mapIndexes)) {
              mapIndexes[element.Key_name] = new Set();
            }
            mapIndexes[element.Key_name].add(element.Column_name);
          });

          indexSets = Object.keys(mapIndexes).map(key => mapIndexes[key]);

          if (queries && queries.length) {
            fields = Object.keys(queries[0]);
          }
        });

        it('Should include index of query fields', () => {
          if (fields) {
            const exists = indexExists(fields);
            if (!exists) {
              console.warn(`CREATE INDEX ${fields.join('__')} ON ${table}(${fields.join(',')}) USING BTREE;`);
            }
            expect(exists).toBeTruthy();
          }
        });

        let dates = new Set<string>([]);
        if (!(report instanceof LifetimeConnectorReport)) {
          dates = new Set([...dates, ...report.dateColumns]);
        }

        if (!(report instanceof DateInvariantConnectorReport)) {
          for (const d of dates) {
            it(`should include index of query fields + ${d}`, () => {
              if (fields) {
                const indexFields = [...fields, d];
                const exists = indexExists(indexFields);
                if (!exists) {
                  console.warn(
                    `CREATE INDEX ${indexFields.join('__')} ON ${table}(${indexFields.join(',')}) USING BTREE;`
                  );
                }
                expect(exists).toBeTruthy();
              }
            });
          }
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

        Object.values<any>(report.joins).forEach((t: any) => {
          Object.entries(t).forEach(([n, v]: [string, any]) => joinKey(n, v));
        });
      });
    }

    describe('Report', () => {
      const start = new Date();
      start.setDate(start.getDate() - 2);
      const dateRange: DateRange = {start, end: new Date()};

      it('report should work', async () => {
        if (queries.length) {
          const config = queries[0];
          const data = await report.report(authContext.account, dateRange, config as any);

          expect(data).toBeInstanceOf(DataResponse);
        } else {
          const config = reportQueries[0];
          const data = await report.report(authContext.account, dateRange, config as any);

          expect(data).toBeInstanceOf(DataResponse);
        }
      }, 30000);

      // TODO @AmichayMiara @AmitMoryossef: add generic connector report tests to the above report (online) data
    });
  });
}

// TODO ga config
// if (this.connector.googleAnalyticsConfig) {
//   it('Schema should include all googleAnalyticsConfig fields', () => {
//     expect(this.schema).toBeDefined();
//
//     const gaFields = flatArrayList(Object.values(this.connector.googleAnalyticsConfig));
//
//     const schemaSet = new Set(this.schema.map(col => col.name));
//     gaFields.forEach(f => {
//       expect(schemaSet.has(f)).toBeTruthy();
//     });
//   });
// }

//
// it('Should log if there are any fields that should be currency', () => {
//   expect(this.schema).toBeDefined();
//
//   let allGood = true;
//
//   for (let item of this.schema) {
//     if (item.dataType !== 'NUMBER' || (item.semantics && (item.semantics.semanticType === 'PERCENT' || item.semantics.semanticGroup === 'CURRENCY'))) {
//       continue;
//     }
//
//     const name = item.name.toLowerCase();
//
//     if ((name.includes('cpc') ||
//       name.includes('cpm') ||
//       name.includes('cost') ||
//       name.includes('revenue') ||
//       (name.includes('spend') && !name.includes('suspended') && !name.includes('pending') && !name.includes('credits')) ||
//       name.includes('spent') ||
//       name.includes('cpa') ||
//       name.includes('price') ||
//       (name.includes('fee') && !name.includes('feet') && !name.includes('feedback') && !name.includes('feed'))) &&
//       !(name.includes('numerator') || name.includes('denominator'))) {
//       if (item.requestColumn) {
//         // TODO make sure column is DOUBLE not INT
//         item.tables.forEach((table: any) => {
//           console.error('ALTER TABLE `' + this.connector.type + '_' + table + '` CHANGE ' + item.requestColumn + ' ' + item.requestColumn + ' DOUBLE NULL DEFAULT NULL COMMENT "currency";');
//         });
//       } else {
//         console.warn('Item Should be Currency?', JSON.stringify(item));
//       }
//       console.log('NOT ALL GOOD CURRENCY');
//       allGood = false;
//     }
//   }
//
//   expect(allGood).toBeTruthy();
// });
//
// it('Should log if there are any fields that should be percent', () => {
//   expect(this.schema).toBeDefined();
//
//   let allGood = true;
//
//   for (let item of this.schema) {
//     if (item.dataType !== 'NUMBER' || (item.semantics && (item.semantics.semanticType === 'PERCENT' || item.semantics.semanticGroup === 'CURRENCY'))) {
//       continue;
//     }
//
//     const name = item.name.toLowerCase();
//
//     if (name.includes('rate') && !name.includes('generate') && !name.includes('collaborate')) {
//       if (item.requestColumn) {
//         item.tables.forEach((table: any) => {
//           console.error('ALTER TABLE `' + this.connector.type + '_' + table + '` CHANGE ' + item.requestColumn + ' ' + item.requestColumn + ' DOUBLE NULL DEFAULT NULL COMMENT "percent";');
//         });
//       } else {
//         console.warn('Item Should be percent?', JSON.stringify(item));
//       }
//       allGood = false;
//     }
//   }
//
//   expect(allGood).toBeTruthy();
// });
