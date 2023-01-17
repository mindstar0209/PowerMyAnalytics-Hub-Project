import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MicrosoftAccount} from '../../../microsoft.account';
import {AuctionInsightEntry, Result1} from '../../../api/types/adinsightservice';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {MicrosoftAuth} from '../../../auth/microsoft.auth';

export interface BingCompetitionReportConfig extends ReportDataConfig {
  account: string;
}

export class BingCompetitionReport extends ConnectorReport<MicrosoftAccount, BingCompetitionReportConfig> {
  type = 'competition';
  dateColumns = ['TimePeriod'];

  formatDate(date: string) {
    // MM/DD/YYYY -> YYYY-MM-DD
    const [month, day, year] = date.split('/');
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  buildDailyData(auctionInsightEntry: AuctionInsightEntry[]) {
    return flatArrayList(
      auctionInsightEntry.map(domain => {
        return domain.SegmentedKpis!.AuctionInsightKpi!.map(aggregatedKpi => ({
          ...aggregatedKpi,
          domain: domain.DisplayDomain,
          TimePeriod: this.formatDate(aggregatedKpi.Segments!.string![0]),
          Segments: undefined,
        }));
      })
    );
  }

  buildSummaryData(auctionInsightEntry: AuctionInsightEntry[]) {
    return auctionInsightEntry.map(domain => ({
      domain: domain.DisplayDomain,
      ...domain.AggregatedKpi,
    }));
  }

  buildData(result: Result1) {
    const {Entries, Segments} = result;
    if (!Entries) {
      return [];
    }

    const AuctionInsightEntry = Entries.AuctionInsightEntry!;
    const report = Segments ? this.buildDailyData(AuctionInsightEntry) : this.buildSummaryData(AuctionInsightEntry);

    return report.map((datum: any) => {
      // unique field name for AveragePosition
      datum.competitionAveragePosition = datum.AveragePosition;
      delete datum.AveragePosition;
      return datum;
    });
  }

  async report(account: MicrosoftAccount, dateRange: DateRange, config: BingCompetitionReportConfig) {
    const client = MicrosoftAuth.getClient(account);

    const result = await client.getAuctionInsightData(config.account, dateRange.start, dateRange.end, config.fields);
    const report = this.buildData(result);
    return new DataResponse(report);
  }

  queries(account: MicrosoftAccount) {
    return [];
  }

  reportQueries(account: MicrosoftAccount) {
    const accounts = account.activeAccounts ?? [];
    return accounts.map(a => ({account: a.Id}));
  }
}
