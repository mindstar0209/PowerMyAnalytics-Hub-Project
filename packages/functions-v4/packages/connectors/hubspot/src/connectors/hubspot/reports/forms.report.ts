import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {formatDateRange} from './utils';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../constants';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class HubspotFormsReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'forms';

  maxReportDays = Infinity;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubSpotAuth.getClient(account);

    const {start, end} = formatDateRange(dateRange);
    const dateStart = toShortISO(dateRange.start);

    const forms = await client.formsTotal(start, end, config?.page);
    // get form dimensions (can become dateRangeInv table if live request will make problems)
    const formsDimensionsMap: Dictionary = {};
    if (
      account.scopes.includes('forms') && // new scope "forms" added (2020-05-10). old users that not have this scope will get only form_id without dimensions
      config.fields &&
      (config.fields.includes('form_name') || config.fields.includes('form_type'))
    ) {
      // query form dimensions only if needed
      const formsDimensions = await client.formsDimensions();

      formsDimensions.data.forEach((form: any) => {
        formsDimensionsMap[form.guid] = this.formDimensions(form);
      });

      forms.data.breakdowns
        .map((datum: any) => datum.breakdown)
        .filter((f: any) => !formsDimensionsMap[f])
        .map((f: any) => {
          formsDimensionsMap[f] = {
            form_name: `Deleted form ${f}`,
            form_type: 'DELETED',
          };
        });
    }

    const report = forms.data.breakdowns.map((datum: any) => {
      datum.date = dateStart;
      datum.form_id = datum.breakdown;
      delete datum.breakdown;
      delete datum.mappedBreakdown;

      return {...datum, ...formsDimensionsMap[datum.form_id]};
    });

    return new DataResponse(report, forms.extras);
  }

  private formDimensions(form: any) {
    return {
      form_name: form.name,
      form_type: form.formType,
    };
  }

  queries(account: HubspotAccount) {
    return [];
  }

  reportQueries(account: HubspotAccount) {
    return super.queries(account);
  }
}
