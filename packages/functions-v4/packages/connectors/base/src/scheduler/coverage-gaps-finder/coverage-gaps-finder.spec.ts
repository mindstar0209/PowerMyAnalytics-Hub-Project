import {getAccountNonCoverage, getDaysArray, getLastRange} from "./coverage-gaps-finder";
import {sql} from "@pma-functions/core/src/services";
import {toShortISO} from "@pma/shared/utils/date/date";
import {ProviderAccountDocument} from "../../account.document";
import {arrayToAsyncGenerator} from '@pma-functions/shared/src/generator/generator';

describe('CoverageFindGaps', () => {
  it('should generate array of days', async () => {
    const start = new Date('2024-04-27');
    const end = new Date('2024-04-30');

    const daysArray = getDaysArray(start,end);
    expect(daysArray).toEqual([
      '2024-04-27',
      '2024-04-28',
      '2024-04-29',
      '2024-04-30',
    ]);
  });

  it('should get last gap range', async () => {
    const nonCoverage = new Set(['2019-04-27', '2024-04-27', '2024-04-28', '2024-04-29', '2024-04-30']);

    const daysArray = getLastRange(nonCoverage);
    expect(daysArray).toEqual({
      start: '2024-04-27',
      end: '2024-04-30'
    });
  });

  it('should get last gap range for a one day gap', async () => {
    const nonCoverage = new Set(['2024-04-27']);

    const lastRange = getLastRange(nonCoverage);
    expect(lastRange).toEqual({
      start: '2024-04-27',
      end: '2024-04-27'
    });
  });

  it('should return only 31 days range if the gap is greater than', async () => {
    const start = new Date('2023-04-27');
    const end = new Date('2024-04-27');

    const nonCoverage = new Set(getDaysArray(start,end));

    const lastRange = getLastRange(nonCoverage);
    expect(lastRange).toEqual({
      start: '2024-03-28',
      end: '2024-04-27'
    });
  });

  it('should return account non coverage dictionary', async () => {
    const today = new Date();
    today.setDate(today.getDate() - 10);
    const date = toShortISO(today);

    const refId = 'some-refId';
    const subType = 'some-report';
    const query = `{account: ${subType}}}`;
    const rows = [{
      refId,
      subType,
      query,
      start: date,
      end: date
    }];
    const sqlSpy = jest.spyOn(sql, 'streamQuery').mockReturnValue(arrayToAsyncGenerator(rows));

    const nonCoverageDictionary = await getAccountNonCoverage('some-connector', [] as ProviderAccountDocument[]);

    expect(sqlSpy).toHaveBeenCalled();
    expect(nonCoverageDictionary).toBeDefined();
    expect(nonCoverageDictionary[refId]).toBeDefined();
    expect(nonCoverageDictionary[refId][subType]).toBeDefined();
    expect(nonCoverageDictionary[refId][subType][query]).toBeDefined();
    expect(nonCoverageDictionary[refId][subType][query].has(date)).toBeFalsy(); // delete covered dates
  });
});
