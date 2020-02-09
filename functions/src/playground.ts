import {AmazonMWSConnector, AmazonMWSReportDataConfig} from './connectors/amazonmws/amazonmws.connector';
import {AccountsService} from './services/accounts.service';

const MockExpressResponse = require('mock-express-response');


// const defaultDateRange: DateRange = {
//   start: new Date('2020-01-01'),
//   end: new Date('2020-01-06'),
// };

const mockReq: any = {
  headers: {
    authorization: 'Bearer 225d1a22-4c37-4c28-bd98-cfaaadd979db'
  },
  query: {
    config: '{"account":"23366"}',
    start: '2019-10-01',
    end: '2019-10-05',
    fields: 'CampaignName,Impressions,TimePeriod',
    aggregate: ''
  }
};

const mockRes = new MockExpressResponse({
  request: mockReq
});
mockRes.json = (json: any) => console.log('Response', json);


async function main() {
  // const connectors = Array.from(ConnectorsList).filter(c => c.type === 'walmart');
  // while (connectors.length > 0) {
  //   await Promise.all(connectors.splice(0, 7).map(c => c.templateTester.test()))
  // }

  const connector = new AmazonMWSConnector();
  const accountSnapshot = await AccountsService.accountRef('amazonmws-A21J0N0ZYP0SZ9').get();
  const account = await connector.provider.getAccount(accountSnapshot);

  const dateRange = {
    start: new Date('2020-02-07'),
    end: new Date('2020-02-09'),
  };
  const config: AmazonMWSReportDataConfig = {
    'type': 'excess_inventory_FBA',
    'account_id': 'A21J0N0ZYP0SZ9',
    'marketplace_id': 'ATVPDKIKX0DER'
  } as AmazonMWSReportDataConfig;
  await connector.syncData(account, dateRange, config);

  // const users: Dictionary = {};
  //
  // const organizations = await OrganizationsService.collection.get();
  // organizations.docs.forEach(doc => {
  //   Object.keys(doc.get('users')).forEach(uid => {
  //     if(!(uid in users)) {
  //       users[uid] = [];
  //     }
  //     users[uid].push(doc.ref);
  //   });
  // });
  //
  // await Promise.all(Object.entries(users).map(async ([uid, organizations]) => {
  //   await UsersService.userRef(uid).update({organizations});
  // }));
  //
  // console.log(users);

  // await importer.run({
  //   "collection" : "gaImports",
  //   "dates" : {
  //     "end" : "2020-01-29",
  //     "exclusive" : false,
  //     "start" : "2020-01-22"
  //   },
  //   "priority" : false,
  //   "refId" : "oz6olVWQs1wlQNBmeDAC",
  //   "subType" : "imports",
  //   "time" : 1580295905556,
  //   "tracker" : "google_analytics/imports/c94970b3-d54b-4d5b-bf2a-7ed38db79d35",
  //   "type" : "google_analytics"
  // })

  // const today = toShortISO(new Date());
  //
  // await AccountsService.updateUsage('facebook-1580411788887233', 'facebook_ads', 'act_1993062910808896', today);

  // const connector = new AmazonMWSConnector();
  // const accountSnapshot = await AccountsService.accountRef('amazonmws-A21J0N0ZYP0SZ9').get();
  // const account = await  connector.provider.getAccount(accountSnapshot);
  //
  // const dateRange = {
  //   start: new Date('2020-01-25'),
  //   end: new Date('2020-01-27'),
  // };
  // const config: AmazonMWSReportDataConfig = {"type":"orders","account_id":"A21J0N0ZYP0SZ9"};
  // await connector.syncData(account, dateRange, config);


  // await tasker.tasksRef.remove();
  // await tasker.cronCreateTasks(true);

  // await new FacebookInstagramConnector().run({
  //   'dates': {
  //     'end': '2020-01-18',
  //     'exclusive': false,
  //     'start': '2020-01-16'
  //   },
  //   'errors': ['Cannot read property \'insights\' of undefined'],
  //   'failed': 1,
  //   'priority': false,
  //   'query': {
  //     'page_id': '111445754049'
  //   },
  //   'refId': 'facebook-1580411788887233',
  //   'subType': 'account_lifetime',
  //   'time': 1579305960843,
  //   'tracker': 'facebook_instagram/account_lifetime/3aaad451-c6c1-4b97-91eb-20bfdd792f59',
  //   'type': 'facebook_instagram'
  // })

  // await tasker.execTask({
  //   "collection" : "gaImports",
  //   "dates" : {
  //     "end" : "2020-01-20",
  //     "exclusive" : false,
  //     "start" : "2019-12-20"
  //   },
  //   query: {},
  //   "priority" : false,
  //   "refId" : "oz6olVWQs1wlQNBmeDAC",
  //   "subType" : "imports",
  //   "time" : 1579510244634,
  //   "tracker" : "google_analytics/imports/58b5d30a-f7b1-4f75-8964-b1b4aac0cb07",
  //   "type" : "google_analytics"
  // });
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });



