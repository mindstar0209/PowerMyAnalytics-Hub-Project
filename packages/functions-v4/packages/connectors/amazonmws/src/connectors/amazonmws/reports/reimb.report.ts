import {AmazonMWSAccount} from '../../../amazonmws.account';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {BaseReports} from './_amazonMWSBaseReports';

export class AmazonMWSReimbReport extends BaseReports {
  type = 'reimb';
  reportType = 'GET_FBA_REIMBURSEMENTS_DATA';

  maxReportDays = 60;

  async buildData(res: DataResponse, config: any, account: AmazonMWSAccount) {
    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = fixed.approval_date;

      return fixed;
    });
  }
}
