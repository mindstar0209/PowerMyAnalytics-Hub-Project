/// <reference path="../http/type.d.ts" />
import * as expect from 'expect';
import {DataConnector} from './base/base.connector';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
import {ConnectorsList} from './index';
import {ProviderAccountDocument} from './base/account.document';
import {AccountsService} from '../services/accounts.service';
import {ConfigItem, SchemaItem} from '../../../shared/types/connector';
import {sql} from '../services/sql-database/sql-database.service';
import {calcFormula} from '../utils/sub-objects/sum-objects';

const connectorInstances: Dictionary<DataConnector> = {};
ConnectorsList.forEach(c => connectorInstances[c.type] = c);

// const stagingConnectors: [string, DataConnector][] = [
//   // ['facebook-1580411788887233', connectorInstances.facebook_ads],
//   ['facebook-1580411788887233', connectorInstances.facebook_pages],
//   ['facebook-1580411788887233', connectorInstances.facebook_instagram],
//   ['bing-94001157', connectorInstances.bing],
//   ['mailchimp-33369841', connectorInstances.mailchimp],
//   ['google-106704500769375433954', connectorInstances.google_mybusiness],
//   ['criteo-38696', connectorInstances.criteo],
//   ['walmart-2e3822c9-84a1-46d8-af42-ec0bbd78b9af', connectorInstances.walmart],
//   ['pinterest-611434224318275624', connectorInstances.pinterest],
//   ['shareasale-66636', connectorInstances.shareasale],
//   ['perfectaudience-rob@oboagency-com', connectorInstances.perfectaudience],
//   //   new AdRollConnector(),
//   ['cartstack-k5FZY15K', connectorInstances.cartstack],
//   ['paypal-orders_api1-greekinternetmarket-com', connectorInstances.paypal],
//   ['twitter-1057843424', connectorInstances.twitter_analytics],
//   ['yahoo-5A52KHMOBMGZAGR3QRPU4MPVQI', connectorInstances.yahoo],
//   //   new QuickBooksConnector(),
//   ['outbrain-morgan-jones@powermyanalytics-com', connectorInstances.outbrain],
//   //   new SnapchatConnector(),
//   ['linkedin-wMONms-B47', connectorInstances.linkedin_companies],
//   ['linkedin-wMONms-B47', connectorInstances.linkedin_ads],
//   //   new EbayConnector(),
//   //   new HubSpotConnector(),
//   ['amazonmws-A21J0N0ZYP0SZ9', connectorInstances.amazonmws],
//   ['taboola-taboolaaccount-fletcherallenhcgmailcom', connectorInstances.taboola]
// ];

const productionConnectors: [string, DataConnector][] = [
  // ['facebook-1580411788887233', connectorInstances.facebook_ads],
  // ['facebook-1788733877929724', connectorInstances.facebook_pages],
  // ['facebook-1580411788887233', connectorInstances.facebook_instagram],
  // ['bing-94001157', connectorInstances.bing],
  // ['amazonmws-A21J0N0ZYP0SZ9', connectorInstances.amazonmws],
  // ['linkedin-GCT-4Fj2RS', connectorInstances.linkedin_companies],

  // ['linkedin-GCT-4Fj2RS', connectorInstances.linkedin_ads],
  // ['google-108261413761964836678', connectorInstances.google_mybusiness],
  // ['adroll-FNRPOM7QYVADDFMZCR4L32', connectorInstances.adroll],
  // ['mailchimp-70467269', connectorInstances.mailchimp],
  // ['twitter-1057843424', connectorInstances.twitter_analytics],
  // ['hubspot-6242788', connectorInstances.hubspot],
  // ['criteo-38696', connectorInstances.criteo],
  // ['pinterest-652107358452877733', connectorInstances.pinterest],
  // ['yahoo-5A52KHMOBMGZAGR3QRPU4MPVQI', connectorInstances.yahoo_gemini],
  // ['ebay-greekinternetmarket', connectorInstances.ebay],
  // ['snapchat-d7648645-61d6-4332-9692-8bd7f44505aa', connectorInstances.snapchat],
  // ['shopify-6502219812', connectorInstances.shopify],
  // ['paypal-orders_api1-greekinternetmarket-com', connectorInstances.paypal],
  // ['outbrain-morgan-jones@powermyanalytics-com', connectorInstances.outbrain],
  // ['walmart-2e3822c9-84a1-46d8-af42-ec0bbd78b9af', connectorInstances.walmart],
  // ['quickbooks-193514843891314', connectorInstances.quickbooks],
  // ['perfectaudience-powermyanalytics@gmail-com', connectorInstances.perfectaudience],
  // ['shareasale-29056', connectorInstances.shareasale],
  // ['cartstack-k5FZY15K', connectorInstances.cartstack],
  // ['taboola-taboolaaccount-fletcherallenhcgmailcom', connectorInstances.taboola],
  // ['campaignmonitor-software@ginmon-de', connectorInstances.campaignmonitor],
  // ['quora-521408208b16406ebd7552bd6665ac1a', connectorInstances.quora],
  // ['stripe-acct_1DA3eKGBf6bzWHeN', connectorInstances.stripe],
  ['constantcontact-info@idfa-org', connectorInstances.constantcontact],
];

const connectors = productionConnectors;

describe('Connectors', function () {
  this.timeout(20000);

  // @ts-ignore
  before(() => {
    console.info = () => {
    };
  });

  connectors.forEach(([accountId, connector]: [string, DataConnector]) => {
    let account: ProviderAccountDocument;
    if (!connector) {
      throw new Error(accountId + ' Not assigned to correct connector');
    }

    describe(connector.title, () => {
      it('Connector reportTypes should be defined', () => {
        expect(connector.reportTypes.length).toBeGreaterThan(0);
      });

      it('Should get account from account ID', async () => {
        const accountSnapshot = await AccountsService.accountRef(accountId).get();
        account = await connector.provider.getAccount(accountSnapshot);
      });

      describe('Account Profile', () => {
        let profile: Omit<ProviderAccountDocument, 'token' | 'type' | 'organizations'>;
        it('Should get profile from token', async () => {
          expect(account).toBeDefined();
          profile = await connector.provider.account(account.token);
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

        describe('ID', () => {
          beforeEach(() => {
            expect(profile).toBeDefined();
          });

          it('ID method should return a none-empty string', () => {
            const id = connector.provider.id(profile as ProviderAccountDocument);
            expect(['string', 'number'].indexOf(typeof id) > -1).toBeTruthy();
            expect(id).toBeTruthy();
          });
        });
      });

      let config: ConfigItem[];
      describe('Config', () => {
        it('Should get config', async () => {
          config = await connector.accountConfig(account);
          expect(Array.isArray(config)).toBeTruthy();
        });

        const cmk = connector.configMainKey;
        if (cmk) {
          it('Config should match configMainKey', () => {
            expect(config).toBeDefined();

            const names = new Set(config.map(c => c.name));
            expect(names.has(cmk)).toBeTruthy();
          });

          it('Config mainKey should not have commas', () => {
            expect(config).toBeDefined();

            const mainItem: ConfigItem | undefined = config.find(c => c.name === cmk);
            if (mainItem && (mainItem.type === 'SELECT_SINGLE' || mainItem.type === 'SELECT_MULTIPLE')) {
              for (const option of mainItem.options as any[]) {
                expect(String(option.value).indexOf(',')).toBe(-1);
              }
            }
          });
        }

        it('Config should not include accountId / organizationId', () => {
          expect(config).toBeDefined();

          const names = new Set(config.map(c => c.name));
          expect(names.has('accountId')).toBeFalsy();
          expect(names.has('organizationId')).toBeFalsy();
        });

        it('Should re-get account from account ID', async () => {
          const accountSnapshot = await AccountsService.accountRef(accountId).get();
          account = await connector.provider.getAccount(accountSnapshot);
        });
      });

      describe('Schema', function () {
        let schema: SchemaItem[];
        it('Should get schema', async () => {
          schema = await connector.schema(undefined, false, -1);
          expect(Array.isArray(schema)).toBeTruthy();
        });


        it('Should log if there are any fields that should be currency', () => {
          expect(schema).toBeDefined();

          let allGood = true;

          for (let item of schema) {
            if (item.dataType !== 'NUMBER' || (item.semantics && (item.semantics.semanticType === 'PERCENT' || item.semantics.semanticGroup === 'CURRENCY'))) {
              continue;
            }

            const name = item.name.toLowerCase();

            if ((name.includes('cpc') ||
              name.includes('cpm') ||
              name.includes('cost') ||
              name.includes('revenue') ||
              (name.includes('spend') && !name.includes('suspended') && !name.includes('pending')) ||
              name.includes('spent') ||
              name.includes('cpa') ||
              name.includes('price') ||
              (name.includes('fee') && !name.includes('feet') && !name.includes('feedback') && !name.includes('feed'))) &&
              !(name.includes('numerator') || name.includes('denominator'))) {
              if (item.requestColumn) {
                // TODO make sure column is DOUBLE not INT
                item.tables.forEach((table: any) => {
                  console.error('ALTER TABLE `' + connector.type + '_' + table + '` CHANGE ' + item.requestColumn + ' ' + item.requestColumn + ' DOUBLE NULL DEFAULT NULL COMMENT "currency";');
                });
              } else {
                console.warn('Item Should be Currency?', JSON.stringify(item))
              }
              allGood = false;
            }
          }

          expect(allGood).toBeTruthy();
        });

        it('Should log if there are any fields that should be percent', () => {
          expect(schema).toBeDefined();

          let allGood = true;

          for (let item of schema) {
            if (item.dataType !== 'NUMBER' || (item.semantics && (item.semantics.semanticType === 'PERCENT' || item.semantics.semanticGroup === 'CURRENCY'))) {
              continue;
            }

            const name = item.name.toLowerCase();

            if (name.includes('rate') && !name.includes('generated')) {
              if (item.requestColumn) {
                item.tables.forEach((table: any) => {
                  console.error('ALTER TABLE `' + connector.type + '_' + table + '` CHANGE ' + item.requestColumn + ' ' + item.requestColumn + ' DOUBLE NULL DEFAULT NULL COMMENT "percent";');
                });
              } else {
                console.warn('Item Should be percent?', JSON.stringify(item))
              }
              allGood = false;
            }
          }

          expect(allGood).toBeTruthy();
        });


        it('Schema fields should have tables array', () => {
          expect(schema).toBeDefined();

          schema.forEach(c => {
            expect(Array.isArray(c.tables)).toBeTruthy();
          });
        });

        const schemaColumnPattern = /^[a-zA-Z0-9_]*$/;

        it('Schema column name shouldn\'t have special characters', () => {
          expect(schema).toBeDefined();

          schema.forEach(col => {
            expect(col.name).toMatch(schemaColumnPattern);
          });
        });


        it('Schema shouldn\'t have two columns with the same name', () => {
          expect(schema).toBeDefined();

          let duplicates = false;
          schema.forEach((col, i) => {
            schema.forEach((col2, j) => {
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

        it('Schema shouldn\'t have two columns with the same label', () => {
          expect(schema).toBeDefined();

          let duplicates = false;
          schema.forEach((col, i) => {
            schema.forEach((col2, j) => {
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
          expect(schema).toBeDefined();

          // Build fake data
          const fakeData: Dictionary = {};
          schema.forEach(s => {
            if (s.semantics) {
              if (s.semantics.conceptType === 'DIMENSION') {
                if (s.semantics.semanticType === 'YEAR_MONTH_DAY') {
                  fakeData[s.name] = '20200101';
                } else if (s.semantics.semanticType === 'YEAR_MONTH_DAY_HOUR') {
                  fakeData[s.name] = '2020010116';
                } else {
                  fakeData[s.name] = 'test.test';
                }
              } else {
                fakeData[s.name] = 1;

              }
            } else {
              fakeData[s.name] = 1;
            }
          });

          let didFail = false;

          for (const s of schema.filter(s => s.formula)) {
            try {
              calcFormula(fakeData, [fakeData], fakeData, s.formula as string);
            } catch (e) {
              console.error(s.formula, e);
              didFail = true;
            }
          }
          expect(didFail).toBeFalsy();
        });
      });

      let queries: Dictionary<any[]>;
      describe('Report Queries', () => {
        it('Should get queries from account', async () => {
          expect(account).toBeDefined();
          queries = await connector.reportQueries(account) as Dictionary<any[]>;
          expect(Object.keys(queries).length).toBeGreaterThan(0);
        });

        it('Queries should have a value', () => {
          expect(queries).toBeDefined();

          Object.values(queries).forEach((vals: any[]) => {
            expect(vals.length).toBeGreaterThan(0);
            vals.forEach(v => {
              expect(Object.keys(v).length).toBeGreaterThan(0);
            })
          });
        });

        const cmk = connector.configMainKey;
        if (cmk) {
          it('Queries should use config main key', () => {
            expect(queries).toBeDefined();

            Object.values(queries).forEach((vals: any[]) => {
              vals.forEach(v => {
                expect(v).toHaveProperty(cmk);
              })
            });
          });
        }

        // @ts-ignore
        describe(connector.title + ' DB Indexes', function () {
          this.timeout(10000);
          const TablesWithIndexes = connector.reportTypes.filter(t => !connector.dontFetch.has(t));

          TablesWithIndexes.forEach(type => {
            describe(type, () => {
              let indexSets: Set<any>[];

              // function - returns true if sets equal
              const indexExists = (f: any[]) => indexSets.some((s: Set<any>) => {
                const union = new Set([...Array.from(s), ...f].map(s => s.toLowerCase()));
                return union.size === s.size && union.size === f.length;
              });

              const table = connector.type + '_' + type;

              let fields: string[];
              // @ts-ignore
              before(async () => {
                const indexes = await sql.query(`SHOW INDEX FROM ${table}`);

                // grouping indexes
                const mapIndexes: Dictionary<Set<any>> = {};
                indexes.forEach(element => {
                  if (element.Non_unique) {
                    if (!(element.Key_name in mapIndexes)) {
                      mapIndexes[element.Key_name] = new Set();
                    }
                    mapIndexes[element.Key_name].add(element.Column_name)
                  }
                });

                indexSets = Object.keys(mapIndexes).map(key => mapIndexes[key]);

                if (queries && queries[type].length > 0) {
                  fields = Object.keys(queries[type][0]);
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

              if (!connector.dateRangeInvariant.has(type)) {
                it(`Should include index of query fields + ${connector.dateColumn}`, async () => {
                  expect(fields).toBeDefined();

                  const indexFields = [...fields, connector.dateColumn];
                  const exists = indexExists(indexFields);
                  if (!exists) {
                    console.warn(`CREATE INDEX ${indexFields.join('__')} ON ${table}(${indexFields.join(',')}) USING BTREE;`);
                  }
                  expect(exists).toBeTruthy();
                });
              }

              if (type in connector.lifetimeReporting) {
                const lifetimeFields = connector.lifetimeReporting[type][1].concat([connector.lifetimeReporting[type][0]]);
                it(`Should lifetime reporting include index of query fields + ${lifetimeFields.join(', ')}`, async () => {
                  expect(fields).toBeDefined();

                  const indexFields = Array.from(new Set([...fields, ...lifetimeFields]));
                  const exists = indexExists(indexFields);
                  if (!exists) {
                    console.warn(`CREATE INDEX ${indexFields.join('__')} ON ${table}(${indexFields.join(',')}) USING BTREE;`);
                  }
                  expect(exists).toBeTruthy();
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

              Object.keys(connector.tablesJoin).forEach(t => {
                Object.keys(connector.tablesJoin[t]).forEach(n => joinKey(n, connector.tablesJoin[t][n]));
              })
            });
          });
        });
      });

      // describe('Sync Data', function () {
      //   this.timeout(600000);
      //
      //   const start = new Date();
      //   start.setDate(start.getDate() - 2);
      //   const dateRange: DateRange = {start, end: new Date()};
      //
      //   connector.reportTypes.forEach(type => {
      //     it(`Should '${type}' with all fields work`, async () => {
      //       expect(queries).toBeDefined();
      //       expect(queries[type].length).toBeGreaterThan(0);
      //
      //       const config = {type, ...queries[type][0]};
      //
      //       const reportType = connector.constructor.name.replace('Connector', 'ReportDataConfig')
      //       console.log(`
      //             const connector = new ${connector.constructor.name}();
      //             const accountSnapshot = await AccountsService.accountRef('${accountId}').get();
      //             const account = await  connector.provider.getAccount(accountSnapshot);
      //
      //             const dateRange = {
      //               start: new Date('${toShortISO(dateRange.start)}'),
      //               end: new Date('${toShortISO(dateRange.end)}'),
      //             };
      //             const config: ${reportType} = ${JSON.stringify(config)} as ${reportType};
      //             await connector.syncData(account, dateRange, config);
      //             `);
      //
      //       const data = await connector.syncData(account, dateRange, config);
      //       expect(Array.isArray(data)).toBeTruthy();
      //     });
      //
      //   });
      // });
    });
  });
});
