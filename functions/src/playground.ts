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
  for (let c of ConnectorsList) {
    console.log(c.title);
    await c.templateTester.test();
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });



