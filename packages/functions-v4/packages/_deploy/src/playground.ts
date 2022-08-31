import {database, firestore, storage} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';

servicesInitFirebase(firestore());

import {DummyDataMonitor} from '@pma-functions/monitoring/src/monitors/dummy-data.monitor';

async function main() {
  // const scheduler = new SchemaMonitor((<any>storage()).bucket());
  // await scheduler.monitor({query: {connectorType: 'facebook_ads'}} as any);

  const scheduler = new DummyDataMonitor(database());
  await scheduler.monitor({query: {connectorType: 'mailchimp'}} as any);
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
