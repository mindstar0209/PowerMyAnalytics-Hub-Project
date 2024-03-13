import {ConnectorReport, LifetimeConnectorReport} from './connector.report';
import {Connector} from '../connector';
import {ProviderAccountDocument} from '../../account.document';
import {flatten} from '@pma/shared/utils/flatten/flatten';
import {DateRange} from '@pma/shared/interfaces/date-range';

const moment = require('moment-timezone');

export function testConnectorReport(
  account: ProviderAccountDocument,
  connector: Connector,
  report: ConnectorReport,
  setup: CallableFunction,
  dateField?: string,
  config?: any
) {
  describe('Extended connector report spec', () => {
    let data: any[];
    let dateRange: DateRange;

    beforeAll(async () => {
      setup();
      dateRange = {start: new Date('2021-12-04'), end: new Date('2021-12-07')};
    });

    beforeEach(async () => {
      data = (await report.syncData(account, dateRange, config ?? ({} as any))).map(datum => flatten(datum));
    }, 20000);

    it('should not have id field', async () => {
      expect(data.every((datum: any) => !('id' in datum))).toBeTruthy();
    });

    if (!(report.kind === 'invariant')) {
      it('should include dateColumns', async () => {
        const dateColumnsClone = Array.from(report.dateColumns);

        expect(dateColumnsClone.length).toBeGreaterThan(0);

        const defaultDateColumn = dateColumnsClone.shift() as any as string;
        expect(data.every((datum: any) => datum[defaultDateColumn] && new Date(datum[defaultDateColumn]))).toBeTruthy();
        expect(
          data.every((datum: any) => dateColumnsClone.every(dateColumn => !datum[dateColumn] || new Date(dateColumn)))
        ).toBeTruthy();
      });
    }

    it('should include join fields', async () => {
      const joinsFields = Object.values(report.joins).map(j => j.keys);

      if (joinsFields.length) {
        // ignore queries keys because we add it to the response after this stage
        const reportQueries = report.reportQueries(account);
        const queriesKeys = new Set(Object.keys(reportQueries[0]));

        for (const joinFields of joinsFields) {
          const joinFieldsNotInQueries = joinFields.filter(j => !queriesKeys.has(j));

          const isPaddingRow = (datum: any) => Object.keys(datum).length === 1 && report.dateColumns[0] in datum;
          expect(
            data.every((datum: any) => joinFieldsNotInQueries.every(key => key in datum) || isPaddingRow)
          ).toBeTruthy();
        }
      }
    });

    it('should include other reports join fields', async () => {
      const reportQueries = report.reportQueries(account);

      if (reportQueries.length) {
        const queriesKeys = new Set(Object.keys(reportQueries[0]));

        for (const otherReport of connector.reports) {
          if (report.type in otherReport.joins) {
            const joinFields = otherReport.joins[report.type].keys;
            const joinFieldsNotInQueries = joinFields.filter(j => !queriesKeys.has(j));

            expect(data.every((datum: any) => joinFieldsNotInQueries.every(key => datum[key]))).toBeTruthy();
          }
        }
      }
    });

    if (report instanceof LifetimeConnectorReport) {
      it('should include snapshotDateColumn', async () => {
        expect(
          data.every((datum: any) => datum[report.snapshotDateColumn] && new Date(datum[report.snapshotDateColumn]))
        ).toBeTruthy();
      });

      it('should include groupKeys', async () => {
        let queries = report.queries(account);
        if (!queries.length) {
          // in case of lifetime child report, like ebay items report
          queries = report.reportQueries(account);
        }

        // ignore queries keys because we add them to the response after this stage
        const queriesKeys = new Set(Object.keys(queries[0]));
        const groupKeys = report.groupKeys.filter(k => !queriesKeys.has(k));

        expect(data.every((datum: any) => groupKeys.every(key => datum[key]))).toBeTruthy();
      });
    }

    it('parent report should not contain join keys', async () => {
      const reportQueries = report.reportQueries(account);
      if (!reportQueries.length) {
        expect(report.joins).toEqual({});
      }
    });

    if (dateField) {
      if (account.timezone) {
        for (const timezone of ['Asia/Jerusalem', 'America/New_York', 'Europe/London']) {
          it(`should apply timezone settings (${timezone})`, async () => {
            const noTimezone = data[0][dateField];
            const newRes = await report.syncData(
              {...account, timezone} as ProviderAccountDocument,
              {} as any,
              {} as any
            );

            expect(newRes[0][dateField].substring(0, 13)).toEqual(
              moment.tz(noTimezone, timezone).format().substring(0, 13)
            );
          });
        }
      }
    }

    if (report.dateColumns.length > 1) {
      it('dates config should contain all report dates columns', async () => {
        const datesConfig = report.datesConfig();

        expect(datesConfig).not.toBeNull();
        expect(datesConfig!.options!.length).toEqual(report.dateColumns.length);
        for (const column of report.dateColumns) {
          expect(report.dateColumns).toContain(column);
        }
      });
    }
  });
}
