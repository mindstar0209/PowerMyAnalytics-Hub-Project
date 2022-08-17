import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {MailchimpConnector} from '@pma-functions/connectors-mailchimp/src/connectors/mailchimp/mailchimp.connector';
import {accountMiddleware} from '@pma-functions/http/src/account.middleware';
import {organizationMiddleware} from '@pma-functions/http/src/organization.middleware';
import {anyAuthMiddleware} from '@pma-functions/http/src/auth.middleware';
import {servicesInitFirebase} from '@pma-functions/core/src/services';

servicesInitFirebase(firestore());

const MockExpressResponse = require('mock-express-response');
const MockExpressRequest = require('mock-express-request');

async function main() {
  // const scheduler = new SchemaMonitor((<any>storage()).bucket());
  // await scheduler.monitor({query: {connectorType: 'facebook_ads'}} as any);
  const mailchimp = new MailchimpConnector(database(), firestore(), auth());

  const mockReq = new MockExpressRequest({
    url: 'report',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer 2368392c-fd6f-41f9-8c2d-b873ba6cf9eb',
    },
    method: 'POST',
    params: {},
    query: {
      accountId: 'mailchimp-70467269',
      organizationId: 'LythOlpWZHzQFv6XPeRV',
      fields: 'send_time,clicks_click_rate',
      start: '2018-08-10',
      end: '2022-08-12',
      aggregate: true,
    },
    body: {config: {}},
  });

  const mockRes = new MockExpressResponse({request: mockReq});
  mockRes.send = (text: any) => console.log('Response', text);
  mockRes.json = (json: any) => console.log('Response', json);
  await anyAuthMiddleware(firestore(), auth())(mockReq, mockRes, () => {
    console.log('got auth');
  });
  await organizationMiddleware(mockReq, mockRes, () => {
    console.log('got organization');
  });
  await accountMiddleware(firestore())(mockReq, mockRes, () => {
    console.log('got account');
  });
  await mailchimp.reportRequest(mockReq, mockRes);
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
