import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {EbayAuth} from '../../../auth/ebay.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

export type EbayProfilesReportConfig = ReportDataConfig;

export class EbayProfilesReport extends LifetimeConnectorReport<EbayAccount, EbayProfilesReportConfig> {
  type = 'profiles';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity};
  snapshotDateColumn = 'date';
  dateColumns = ['date'];
  groupKeys = ['ebayId'];

  async report(account: EbayAccount, dateRange: DateRange, config: EbayProfilesReportConfig) {
    // const client = EbayAuth.getClient(account);
    const today = toShortISO(new Date());
    const client = EbayAuth.getClient(account);
    const profile = await client.profileReport();

    return profile
      .filter((standardsProfile: any) => standardsProfile.metrics)
      .map((sp: any) => {
        sp.date = toShortISO(today);
        sp.metrics.forEach(({metricKey, value}: any) => {
          sp[metricKey] = value === 'null' ? null : value;
          // change metric 'value' from string to number
          if (typeof value === 'object' && 'value' in value) {
            sp[metricKey].value = Number(sp[metricKey].value);
          }
        });
        delete sp.metrics;

        return sp;
      });
  }

  queries(account: EbayAccount) {
    return [{ebayId: account.id}];
  }
}
