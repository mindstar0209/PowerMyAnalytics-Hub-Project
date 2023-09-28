import {QuoraAPIClient} from './quora.api';
import {QuoraAccount} from '../quora.account';
import {PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('Quora offline tests', () => {
  let client: QuoraAPIClient;
  const pageBlock = {
    data: [
      {
        sampleMetric: '123',
      },
    ],
    paging: {
      totalResults: 2001,
      next: 'https://api.quora.com/ads/v0/campaigns?limit=100&offset=25',
    },
  };
  const paramsBlock = {offset: 1000};

  beforeEach(() => {
    const account = {
      token: {
        access_token: 'some-token',
      },
      id: '123456',
      name: '123456',
      accounts: [{currency: 'USD', id: '987654321', name: 'Testy McTesterson'}],
    } as unknown as QuoraAccount;

    client = new QuoraAPIClient(
      account,
      jest.fn().mockImplementationOnce(() =>
        Promise.resolve({
          ok: true,

          json: () => Promise.resolve(pageBlock),
        })
      )
    );
  });

  describe('Quora API fetch', () => {
    it('should pass extras to report', async () => {
      const expectedExtras = [new PaginationComplexResponse(1001)];

      const res = await client.request('Mock', paramsBlock);

      expect(res.extras).toEqual(expectedExtras);
    });
  });
});
