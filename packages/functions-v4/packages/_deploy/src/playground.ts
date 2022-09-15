import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {
  CriteoCampaignsReport,
  CriteoCampaignsReportConfig,
} from '@pma-functions/connectors-criteo/src/connectors/criteo/reports/campaigns.report';
import {CriteoAuth} from '@pma-functions/connectors-criteo/src/auth/criteo.auth';

async function main() {
  servicesInitFirebase(firestore());

  
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
