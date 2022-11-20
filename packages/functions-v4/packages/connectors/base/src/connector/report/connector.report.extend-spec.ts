import {ConnectorReport, DateInvariantConnectorReport, LifetimeConnectorReport} from './connector.report';
import {DataResponse} from '../../data-response/data-response';
import {Connector} from '../connector';
import {ProviderAccountDocument} from '../../account.document';

const moment = require('moment-timezone');

export function testConnectorReport(
  connector: Connector,
  report: ConnectorReport,
  setup: CallableFunction,
  dateField?: string
) {
  describe('Extended connector report spec', () => {
    let res: DataResponse;
    beforeAll(async () => {
      setup();
      res = await report.report({} as any, {} as any, {} as any);
    });

    it('should not have id field', async () => {
      expect(res.data.every((datum: any) => !('id' in datum))).toBeTruthy();
    });

    if (!(report instanceof DateInvariantConnectorReport)) {
      it('should include dateColumns', async () => {
        const dateColumnsClone = Array.from(report.dateColumns);

        expect(dateColumnsClone.length).toBeGreaterThan(0);

        const defaultDateColumn = dateColumnsClone.shift() as any as string;
        expect(
          res.data.every((datum: any) => datum[defaultDateColumn] && new Date(datum[defaultDateColumn]))
        ).toBeTruthy();
        expect(
          res.data.every((datum: any) =>
            dateColumnsClone.every(dateColumn => !datum[dateColumn] || new Date(dateColumn))
          )
        ).toBeTruthy();
      });
    }

    it('should include join fields', async () => {
      const joinsFields = Object.values(report.joins).map(j => j.keys);

      for (const joinFields of joinsFields) {
        expect(res.data.every((datum: any) => joinFields.every(key => datum[key]))).toBeTruthy();
      }
    });

    it('should include other reports join fields', async () => {
      for (const otherReport of connector.reports) {
        if (report.type in otherReport.joins) {
          const joinFields = otherReport.joins[report.type].keys;
          expect(res.data.every((datum: any) => joinFields.every(key => datum[key]))).toBeTruthy();
        }
      }
    });

    if (report instanceof LifetimeConnectorReport) {
      it('should include snapshotDateColumn', async () => {
        expect(
          res.data.every((datum: any) => datum[report.snapshotDateColumn] && new Date(datum[report.snapshotDateColumn]))
        ).toBeTruthy();
      });

      it('should include groupKeys', async () => {
        expect(res.data.every((datum: any) => report.groupKeys.every(key => datum[key]))).toBeTruthy();
      });
    }

    if (dateField) {
      for (const timezone of ['Asia/Jerusalem', 'America/New_York', 'Europe/London']) {
        it(`should apply timezone settings (${timezone})`, async () => {
          const noTimezone = res.data[0][dateField];

          const newRes = await report.report({timezone} as ProviderAccountDocument, {} as any, {} as any);

          expect(newRes.data[0][dateField]).toEqual(moment.tz(noTimezone, timezone).format().substr(0, 19));
        });
      }
    }
  });
}
