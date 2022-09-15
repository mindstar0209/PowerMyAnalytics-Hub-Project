import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {
  CriteoCampaignsReport,
  CriteoCampaignsReportConfig,
} from '@pma-functions/connectors-criteo/src/connectors/criteo/reports/campaigns.report';
import {CriteoAuth} from '@pma-functions/connectors-criteo/src/auth/criteo.auth';

async function main() {
  servicesInitFirebase(firestore());

  const r = new CriteoCampaignsReport();
  const accountSnapshot: any = await accountsService.ref('criteo-8c9b9dfa35c24103a572d24591ae72f2_EUR').get();
  const account = await new CriteoAuth().getAccount(accountSnapshot);
  const dateRange = {
    start: new Date('2022-04-25'),
    end: new Date('2022-04-27'),
  };
  const config: CriteoCampaignsReportConfig = {
    type: 'campaigns',
    account_id: '22708',
  };
  const report = await r.report(account, dateRange, config);
  console.log(report.data.length);
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
