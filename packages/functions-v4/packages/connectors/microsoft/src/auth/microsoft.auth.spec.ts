import {MicrosoftAuth} from './microsoft.auth';
import {MicrosoftAPIClient} from '../api/microsoft.api';

class MockMicrosoftAPI {
  async getUser() {
    return {
      ContactInfo: {
        Address: {
          CountryCode: 'US',
        },
        ContactByPhone: false,
        ContactByPostalMail: false,
        Email: 'amitmoryossef@gmail.com',
        Id: '94001301',
        Phone1: '+972543333207',
      },
      CustomerId: '719556',
      Id: '94001157',
      LastModifiedByUserId: '94001157',
      LastModifiedTime: {},
      Lcid: 'EnglishUS',
      Name: {
        FirstName: 'Amit',
        LastName: 'Moryossef',
      },
      SecretQuestion: 'None',
      TimeStamp: 'AAAAAId4AnI=',
      UserLifeCycleStatus: 'Active',
      UserName: 'amitmoryossef@gmail.com',
    };
  }

  async getCustomer(customerId: string) {
    return {
      CustomerAddress: {
        City: 'Orlando',
        CountryCode: 'US',
        Id: '2021350',
        Line1: '2497 Coolidge Avenue',
        PostalCode: '32804',
        StateOrProvince: 'FL',
        TimeStamp: 'AAAAAJSdvkU=',
      },
      CustomerFinancialStatus: 'ClearFinancialStatus',
      CustomerLifeCycleStatus: 'Active',
      ForwardCompatibilityMap: {
        KeyValuePairOfstringstring: {
          key: 'ManagedByCustomerId',
          value: '0',
        },
      },
      Id: '719556',
      LastModifiedTime: {},
      Name: 'eComIQ',
      Number: 'C100227998',
      ServiceLevel: 'SelfServeTrusted',
      TimeStamp: 'AAAAABJYpb8=',
    };
  }
}

describe('MicrosoftAuth', () => {
  let api: MicrosoftAPIClient;

  beforeAll(() => {
    api = new MockMicrosoftAPI() as unknown as MicrosoftAPIClient;
  });

  let auth: MicrosoftAuth;

  beforeEach(() => {
    auth = new MicrosoftAuth();
    jest.spyOn(MicrosoftAuth, 'getClient').mockImplementation(() => api);
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  // it('should throw error for missing account token', () => {
  //   expect(() => MicrosoftAuth.getClient({})).toThrow(new Error('Missing account token'));
  // });

  it('should get the correct account object', async () => {
    const account = await auth.account({});

    expect(account).toEqual({
      id: '94001157',
      name: 'eComIQ - Amit Moryossef',
      email: 'amitmoryossef@gmail.com',
      CustomerId: '719556',
      photoURL: null,
    });
  });
});
