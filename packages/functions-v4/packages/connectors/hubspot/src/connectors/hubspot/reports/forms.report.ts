import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {HubspotAccount} from '../../../hubspot.account';
import {HubSpotReportDataConfig} from '../hubspot.connector';
import {formatDateRange} from './utils';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/utils/date/date';

export class HubspotFormsReport extends ConnectorReport<HubspotAccount, HubSpotReportDataConfig> {
  type = 'forms';
  maxReportDays = Infinity;

  async report(account: HubspotAccount, dateRange: DateRange, config: HubSpotReportDataConfig) {
    const client = HubspotAuth.getClient(account);

    if (account.customObjects && config.type in account.customObjects)
      return await client.customObjectsReport(account, dateRange, config);

    const {start, end} = formatDateRange(dateRange);

    const dateStart = toShortISO(dateRange.start);

    const req = await client.getForms(start, end);

    const res = req.data.breakdowns;
    // get form dimensions (can become dateRangeInv table if live request will make problems)
    const formsDimensionsMap: Dictionary = {};
    if (
      account.scopes.includes('forms') && // new scope "forms" added (2020-05-10). old users that not have this scope will get only form_id without dimensions
      config.fields &&
      (config.fields.includes('form_name') || config.fields.includes('form_type'))
    ) {
      // query form dimensions only if needed
      const formsReq = await client.getFormsDimensions();

      const formsRes = formsReq.data;
      formsRes.forEach((form: any) => {
        formsDimensionsMap[form.guid] = this.formDimensions(form);
      });
      // TODO after adding formTypes: 'ALL' - shouldn't get to this code
      // not all forms are being retrieved from formsReq endpoint, ask individually. contact hubspot if this solution make problems
      await Promise.all(
        res
          .map((datum: any) => datum.breakdown)
          .filter((f: any) => !formsDimensionsMap[f])
          .map(async (f: any) => {
            try {
              const formReq = await client.getFormReq(f);
              const formRes = formReq.data;
              formsDimensionsMap[f] = this.formDimensions(formRes);
            } catch (e) {
              // form not found
              if (!(e.message.indexOf('No form found') > -1)) {
                throw e;
              }
              console.log('form not found', e.message);
            }
          })
      );
    }

    const report = res.map((datum: any) => {
      datum.date = dateStart;
      datum.form_id = datum.breakdown;
      delete datum.breakdown;
      delete datum.mappedBreakdown;

      return Object.assign(Object.assign({}, datum), formsDimensionsMap[datum.form_id]);
    });

    return new DataResponse(report);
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
    return [{account_id: account.id}];
  }
}
