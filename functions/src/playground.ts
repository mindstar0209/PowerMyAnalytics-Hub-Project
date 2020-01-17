import {TaskerSQLDatabase} from './background/tasker/tasker-database';
import {ConnectorsList} from './connectors';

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
  const connectors = Array.from(ConnectorsList);
  while (connectors.length > 0) {
    await Promise.all(connectors.splice(0, 5).map(c => c.templateTester.test()))
  }


  // await new TaskerSQLDatabase(ConnectorsList).run({
  //   'refId': '',
  //   subType: '',
  //   'dates': {
  //     'end': '2020-01-17',
  //     'exclusive': false,
  //     'start': '2019-12-18'
  //   },
  //   'errors': ['ER_TRUNCATED_WRONG_VALUE: Incorrect date value: \'shareasale-66636\' for column \'account_id\' at row 1', 'ER_TRUNCATED_WRONG_VALUE: Incorrect date value: \'shareasale-66636\' for column \'account_id\' at row 1', 'ER_TRUNCATED_WRONG_VALUE: Incorrect date value: \'shareasale-66636\' for column \'account_id\' at row 1'],
  //   'failed': 1,
  //   'priority': true,
  //   'query': {
  //     'dates': {
  //       'end': '2020-01-17',
  //       'exclusive': false,
  //       'start': '2019-12-18'
  //     },
  //     'priority': false,
  //     'query': {
  //       'account_id': 'shareasale-66636'
  //     },
  //     'refId': 'shareasale-66636',
  //     'subType': 'progress',
  //     'time': 1579262134061,
  //     'tracker': 'shareasale/progress/c8600f6c-3f22-43bb-a2ec-7d182e694d98',
  //     'type': 'shareasale'
  //   },
  //   'time': 1579262581477,
  //   'type': 'db'
  // })
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });



