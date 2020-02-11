import {AccountsService} from './services/accounts.service';
import {FacebookAdsConnector, FacebookAdsReportDataConfig} from './connectors/facebook/facebook_ads.connector';

const MockExpressResponse = require('mock-express-response');
const MockExpressRequest = require('mock-express-request');


// const defaultDateRange: DateRange = {
//   start: new Date('2020-01-01'),
//   end: new Date('2020-01-06'),
// };

const authorization = 'Bearer 0d6c6d3a-fb82-40b8-b180-c27294ac8f96';

const mockReq = new MockExpressRequest({
  url: '/',
  method: 'GET',
  headers: {
    authorization: authorization
  },
  query: {
    config: '{"account":"act_530766864193549"}',
    start: '2020-01-09',
    end: '2020-02-05',
    fields: 'Subscription',
    organizationId: '6nJmbhZ82Pjar15RKGIK',
    accountId: 'facebook-1580411788887233'
  }
});


const mockRes = new MockExpressResponse({
  request: mockReq
});
mockRes.send = (text: any) => console.log('Response', text);
mockRes.json = (json: any) => console.log('Response', json);

async function main() {

  const connector = new FacebookAdsConnector();
  const accountSnapshot = await AccountsService.accountRef('facebook-1580411788887233').get();
  const account = await connector.provider.getAccount(accountSnapshot);

  const dateRange = {
    start: new Date('2020-02-09'),
    end: new Date('2020-02-11'),
  };
  const config: FacebookAdsReportDataConfig = {
    'type': 'insights_dma',
    'account': 'act_38746196',
    'action_attribution_windows': ''
  } as FacebookAdsReportDataConfig;
  await connector.syncData(account, dateRange, config);

  /** Account Profile **/
  // const provider = new MicrosoftOAuthProvider();
  // const accountSnapshot = await AccountsService.accountRef('bing-34004352').get();
  // const account = await provider.getAccount(accountSnapshot);
  // console.log(await provider.account(account.token));

  /** Account Config **/
  // const connector = new BingConnector();
  // const accountSnapshot = await AccountsService.accountRef('bing-94001157').get();
  // const account = await connector.provider.getAccount(accountSnapshot);
  // await new BingConnector().accountConfig(account);

  /** Run Template Tests Locally **/
  // const connectors = Array.from(ConnectorsList).filter(c => c.type === 'walmart');
  // while (connectors.length > 0) {
  //   await Promise.all(connectors.splice(0, 7).map(c => c.templateTester.test()))
  // }

  /** Create Tasks **/
  // await tasker.cronCreateTasks(true, 'amazonmws');


  // const prevColumns = new Set((await sql.query('SELECT COLUMN_NAME FROM `INFORMATION_SCHEMA`.`COLUMNS` WHERE TABLE_NAME = \'facebook_ads_insights\' AND TABLE_SCHEMA = \'pma\'')).map(r => r.COLUMN_NAME));
  // const newColumns = new Set((await sql.query('SELECT COLUMN_NAME FROM `INFORMATION_SCHEMA`.`COLUMNS` WHERE TABLE_NAME = \'facebook_ads_insights\' AND TABLE_SCHEMA = \'pma-dev\'')).map(r => r.COLUMN_NAME));
  //
  // console.log([...prevColumns].filter(c => !newColumns.has(c)).join(', '))
  // console.log([...newColumns].filter(c => !prevColumns.has(c)).join(', '))


  // const app = new FacebookAdsConnector().exportReportApp();
  // app._router.stack = app._router.stack.filter((m: any) => m.name !== "corsMiddleware");
  // await app._router.handle(mockReq, mockRes, (req: any, res: any) => {
  //   console.log(req, res);
  // });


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



