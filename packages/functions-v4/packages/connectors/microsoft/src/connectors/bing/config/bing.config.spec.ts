import {MicrosoftAPIClient} from '../../../api/microsoft.api';
import {MicrosoftAuth} from '../../../auth/microsoft.auth';
import {BingConnectorConfig} from './bing.config';
import {accountsService} from '@pma-functions/core/src/services';

class MockMicrosoftAPI {
  async getAccountsInfo() {
    return [
      {
        AccountLifeCycleStatus: 'Active',
        Id: '141185809',
        Name: 'Power My Analytics',
        Number: 'F110K23Q',
      },
    ];
  }

  async getAccount(customerId: string) {
    return {
      AccountFinancialStatus: 'ClearFinancialStatus',
      AccountLifeCycleStatus: 'Active',
      AutoTagType: 'Inactive',
      BillToCustomerId: '160472113',
      BusinessAddress: {
        BusinessName: '1970',
        City: 'Orlando',
        CountryCode: 'US',
        Id: '99410924',
        Line1: '2497 Coolidge Avenue',
        PostalCode: '32804',
        StateOrProvince: 'FL',
      },
      CurrencyCode: 'USD',
      Id: '141185809',
      Language: 'English',
      LastModifiedByUserId: '9',
      LastModifiedTime: {},
      LinkedAgencies: {
        CustomerInfo: [
          {
            Id: '719556',
            Name: 'eComIQ',
          },
        ],
      },
      Name: 'Power My Analytics',
      Number: 'F110K23Q',
      ParentCustomerId: '160472113',
      PaymentMethodId: '98089389',
      PrimaryUserId: '98155737',
      TaxInformation: null,
      TimeStamp: 'AAAAAGWVyf4=',
      TimeZone: 'EasternTimeUSCanada',
    };
  }
}

describe('BingConnectorConfig', () => {
  let api: MicrosoftAPIClient;

  beforeAll(() => {
    api = new MockMicrosoftAPI() as unknown as MicrosoftAPIClient;
  });

  let config: BingConnectorConfig;

  beforeEach(() => {
    config = new BingConnectorConfig();
    jest.spyOn(MicrosoftAuth, 'getClient').mockImplementation(() => api);
  });

  it('should create', () => {
    expect(config).toBeTruthy();
  });

  it('should get the correct config array with only active accounts', async () => {
    jest.spyOn(accountsService, 'update').mockImplementation(() => Promise.resolve());

    const items = await config.config({} as any);
    expect(items[0].options).toEqual([
      {
        label: 'Power My Analytics (F110K23Q)',
        value: '141185809',
      },
    ]);
  });
});
