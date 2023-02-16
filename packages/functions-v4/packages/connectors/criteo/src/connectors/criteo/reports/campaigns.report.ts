import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CriteoAccount} from '../../../criteo.account';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {FieldsMapper} from '@pma-functions/shared/src/fields-mapper/fields-mapper';
import {
  criteoDimensions,
  criteoFieldsLegacyToAPI,
  criteoLiveBreakdowns,
  criteoMetrics,
  criteoRequiredDimensions,
  criteoRequiredMetrics,
} from '../constants';
import {CriteoAuth} from '../../../auth/criteo.auth';

export interface CriteoCampaignsReportConfig extends ReportDataConfig {
  account_id: string;
}

export interface CriteoCampaignsReportBody {
  advertiserIds: string;
  currency: string;
  startDate: string;
  endDate: string;
  format: 'JSON';
  dimensions: string[];
  metrics: string[];
  // timezone: string, TODO add timezone selector, default to UTC
}

export class CriteoCampaignsReport extends ConnectorReport<CriteoAccount, CriteoCampaignsReportConfig> {
  type = 'campaigns';

  fieldsMapper = new FieldsMapper(criteoFieldsLegacyToAPI);
  defaultBackfillDays = 4; // Minimum task days

  async report(account: CriteoAccount, {start, end}: DateRange, config: CriteoCampaignsReportConfig) {
    const client = CriteoAuth.getClient(account);

    // TODO make formulas for new fields
    let availableDimensions = Array.from(criteoDimensions);
    if (config.fields) {
      // live requests
      availableDimensions = availableDimensions.concat(criteoLiveBreakdowns);
    }
    const dimensions = subsetFields(
      availableDimensions,
      this.fieldsMapper.translate(config.fields || []),
      criteoRequiredDimensions
    );
    const metrics = subsetFields(
      criteoMetrics,
      this.fieldsMapper.translate(config.fields || []),
      criteoRequiredMetrics
    );

    const res = await client.campaignsReport({
      advertiserIds: String(config.account_id),
      currency: account.currency,
      startDate: toShortISO(start),
      endDate: toShortISO(end),
      format: 'JSON',
      dimensions,
      metrics,
      // timezone: default to UTC, timezone adjustment is available, we may add timezone selector to support it if needed.
    });

    const report = new DataResponse(this.fieldsMapper.buildData(res.data));

    return report.map(datum => {
      if (datum.Month) {
        // Month granularity
        datum.Month = datum.Month.substr(0, 7).replace('-', '');
      }

      return datum;
    });
  }

  queries(account: CriteoAccount) {
    const advertisers = account.advertisers || [];
    return advertisers.map(a => ({
      account_id: a.id,
      Currency: account.currency, // must be called "Currency" like in the db
    }));
  }
}
