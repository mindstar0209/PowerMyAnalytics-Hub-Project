import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {baseBuildData, marketplace} from './util';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';

describe('amazon util', () => {
  it('should send an error if any of the fields I sent are not according to the format', async () => {
    const data = new DataResponse([
      {
        'seller-sku': '055001001',
        price: '123',
      },
      {
        'seller-sku': '055001001',
        price: 'abc',
      },
    ]);
    const fields = ['seller-sku', 'price'];
    expect(() => baseBuildData(data, fields)).toThrow(TryAgainSoonResetAuxiliaryError);
  });

  it('should return market place name', async () => {
    const marketplaceName = marketplace('ATVPDKIKX0DER');

    expect(marketplaceName).toEqual('United States');
  });

  it('should return null', async () => {
    const marketplaceName = marketplace('');

    expect(marketplaceName).toEqual(null);
  });
});
