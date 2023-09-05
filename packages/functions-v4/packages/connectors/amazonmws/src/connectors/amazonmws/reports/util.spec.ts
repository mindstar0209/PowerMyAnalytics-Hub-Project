import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {currentDateTime, verifyReportStructure} from './util';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';

describe('amazon util', () => {
  it('should throw error when return quantity field is no number', async () => {
    const data = new DataResponse([
      {
        quantity: 'a055001001',
      },
    ]);
    const fields = ['quantity'];
    expect(() => verifyReportStructure(data, fields)).toThrow(TryAgainSoonResetAuxiliaryError);
  });

  it('should get current data and time ', async () => {
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:00:00.000Z$/;
    const today = currentDateTime();
    const date = today.toISOString();

    expect(regex.test(date)).toBe(true);
  });
});
