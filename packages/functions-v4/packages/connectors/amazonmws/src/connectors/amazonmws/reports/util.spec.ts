import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {currentDateTime, queriesByMarketplace, verifyReportStructure} from './util';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {AmazonMWSAccount} from '../../../amazonmws.account';

describe('amazon util', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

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
    const fields = ['price'];
    expect(() => verifyReportStructure(data, fields)).toThrow(TryAgainSoonResetAuxiliaryError);
  });

  it('should throw error when return quantity field is no number', async () => {
    const data = new DataResponse([
      {
        quantity: 'a055001001',
      },
    ]);
    const fields = ['quantity'];
    expect(() => verifyReportStructure(data, fields)).toThrow(TryAgainSoonResetAuxiliaryError);
  });

  it('should get empty queries', async () => {
    account.isFBA = 'false';
    const queries = queriesByMarketplace(account, 'mock');

    expect(queries).toEqual([]);
  });

  it('should get current data and time ', async () => {
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:00:00.000Z$/;
    const today = currentDateTime();
    const date = today.toISOString();

    expect(regex.test(date)).toBe(true);
  });
});
